# Gallery maintenance update — 9 December 2026

## Reordering

Open Studio → Paintings → 1. Arrange Paintings. Choose a year, move image cards with First / arrows / Last or drag and drop, then press Save order. Saving updates the published order directly; there is no separate Publish step. The public page can take about a minute to refresh. Undo moves restores the last loaded order. Save or undo before changing years.

The numeric sort field on an individual painting is read-only. Existing drafts have only their sortOrder field synchronized so a later publication does not restore the previous order. Saving is atomic and revision guarded; conflicting edits cause an error instead of overwriting someone else's work. Available page ordering uses the same controls and still shares the existing sortOrder field with the year archive.

## Duplicate image display

The audit found 82 pairs sharing exactly the same Sanity image asset among 486 public archive records. 70 pairs have conflicting years. No records or assets were deleted or archived.

The public archive and Arrange Paintings screen show each asset once. `src/data/painting-image-preferences.json` records the most recently edited document in each pair as of this audit. This is a reversible display preference, not verification that its year/title/status is correct. The fixed mapping prevents later sort edits from switching the displayed record. All original records remain in Edit One Gallery Painting. If a selected document stops qualifying for the gallery, the remaining matching document is displayed.

To resolve a disputed pair, check Michel's records, correct the chosen document, and update its asset's preferred document ID in the mapping. Shared titles with different image assets are not deduplicated. Different uploads of the same painting may still require visual review.

## Happy Client photos

Photo URLs ignore saved Sanity image crops and request an uncropped width-limited image. Thumbnail frames use contain instead of cover, preserving faces and the entire photo. Opening a photo still displays it in the existing full-image viewer.

## Checks

Run `node --test tests/gallery-maintenance.cjs`, `npx tsc --noEmit`, and `npm run build`.
