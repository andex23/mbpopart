// Run: node --test tests/gallery-maintenance.cjs
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const Module = require('node:module');
// Load application TypeScript without adding a test runner dependency.
for (const extension of ['.ts', '.tsx']) require.extensions[extension] = (m, filename) => {
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React, esModuleInterop: true }, fileName: filename,
  });
  m._compile(outputText, filename);
};
const { uniquePaintingImages, movePainting } = require('../src/lib/painting-order.ts');
const preferences = require('../src/data/painting-image-preferences.json');
const [asset, preferred] = Object.entries(preferences)[0];
const record = (id, image = asset) => ({ _id: id, mainImage: { asset: { _ref: image } } });
test('same image appears once, fixed preferred record survives ordering changes', () => {
  const a = record('older-copy'), b = record(preferred);
  assert.deepEqual(uniquePaintingImages([a,b]), [b]);
  assert.deepEqual(uniquePaintingImages([b,a]), [b]);
  assert.deepEqual(uniquePaintingImages([a]), [a]);
});
test('distinct images with identical titles and records without images are preserved', () => {
  const records = [record('a','image-a'),record('b','image-b'),{_id:'c'},{_id:'d'}].map(p => ({...p,title:'Same title'}));
  assert.equal(uniquePaintingImages(records).length,4);
});
test('moving first to last and back preserves every painting without mutating input', () => {
  const original = ['a','b','c'];
  assert.deepEqual(movePainting(original,0,2),['b','c','a']);
  assert.deepEqual(movePainting(movePainting(original,0,2),2,0),original);
  assert.deepEqual(original,['a','b','c']);
  assert.deepEqual(movePainting(original,-1,2),original);
});
test('full client images ignore CMS crops and do not request a forced aspect ratio', () => {
  process.env.NEXT_PUBLIC_SANITY_PROJECT_ID = 'jwkflhwo';
  process.env.NEXT_PUBLIC_SANITY_DATASET = 'production';
  const { getSanityImageUrl } = require('../src/lib/sanity.image.ts');
  const url = getSanityImageUrl({asset:{_ref:'image-abc123-1000x1600-jpg'},crop:{top:.3,bottom:.2,left:0,right:0}}, {width:720,fit:'max',ignoreCrop:true});
  assert.ok(url.includes('w=720'));
  assert.ok(!url.includes('rect='));
  assert.ok(!url.includes('&h='));
});
