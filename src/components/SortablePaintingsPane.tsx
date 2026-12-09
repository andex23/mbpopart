import React from 'react';
import { useClient } from 'sanity';
import { movePainting, archivePaintings } from '@/lib/painting-order';

type Painting = {
  _id: string; _rev: string; title?: string; caption?: string; year?: number;
  sortOrder?: number; imageUrl?: string; mainImage?: unknown; mainImageAlt?: string;
};
interface Props {
  title: string; intro: string; notes?: string[]; query: string; scope: 'year' | 'flat';
  saveButtonLabel: string; resetButtonLabel: string; emptyMessage: string;
  archiveButtonLabel?: string; deleteButtonLabel?: string;
  defaultSelectedYear?: number | null; showYearSelector?: boolean;
}
const button: React.CSSProperties = {
  padding: '9px 13px', border: '1px solid #c9cbd0', borderRadius: 6,
  background: '#fff', color: '#202124', font: 'inherit', cursor: 'pointer',
};
const label = (p: Painting) => p.caption?.trim() || p.title?.trim() || 'Untitled painting';

export default function SortablePaintingsPane({ title, query, scope, emptyMessage,
  defaultSelectedYear = null, showYearSelector = true }: Props) {
  const baseClient = useClient({ apiVersion: '2025-02-19' });
  const client = React.useMemo(() => baseClient.withConfig({ useCdn: false }), [baseClient]);
  const [all, setAll] = React.useState<Painting[]>([]);
  const [year, setYear] = React.useState<number | null>(defaultSelectedYear);
  const [items, setItems] = React.useState<Painting[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [message, setMessage] = React.useState('');
  const [error, setError] = React.useState('');
  const [dragId, setDragId] = React.useState<string | null>(null);
  const [reload, setReload] = React.useState(0);
  const [hiddenCount, setHiddenCount] = React.useState(0);
  const selectVisible = React.useCallback((rows: Painting[]) => scope === 'year' ? archivePaintings(rows) : rows, [scope]);
  const baseline = React.useMemo(() => scope === 'year' ? all.filter(p => p.year === year) : all, [all, scope, year]);
  const dirty = items.map(p => p._id).join('|') !== baseline.map(p => p._id).join('|');
  const years = [...new Set(all.map(p => p.year).filter((y): y is number => typeof y === 'number'))].sort((a, b) => b - a);

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    client.fetch<Painting[]>(query, {}, { perspective: 'published' }).then(rows => {
      if (cancelled) return;
      const visible = selectVisible(rows);
      setHiddenCount(rows.length - visible.length);
      setAll(visible);
      setYear(current => defaultSelectedYear ?? current ?? visible[0]?.year ?? null);
    }).catch(() => { if (!cancelled) setError('Could not load paintings. Use Reload to try again.'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [client, query, selectVisible, defaultSelectedYear, reload]);

  React.useEffect(() => { setItems(baseline); }, [baseline]);
  React.useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function move(from: number, to: number) {
    if (saving || loading) return;
    setItems(current => movePainting(current, from, to));
    setMessage('');
    setError('');
  }

  async function save() {
    if (!dirty || saving) return;
    setSaving(true); setMessage(''); setError('');
    try {
      // Check membership and revisions before touching the published order.
      const latest = selectVisible(await client.fetch<Painting[]>(query, {}, { perspective: 'published' }));
      const current = scope === 'year' ? latest.filter(p => p.year === year) : latest;
      if (current.length !== baseline.length || baseline.some(p => !current.some(c => c._id === p._id && c._rev === p._rev))) {
        throw new Error('These paintings changed while you were arranging them. Your moves are still here. Use Undo moves, then Reload to get the latest version.');
      }
      const draftIds = items.map(p => `drafts.${p._id}`);
      const drafts = await client.fetch<Painting[]>('*[_id in $ids]{_id,_rev}', { ids: draftIds }, { perspective: 'raw' });
      const transaction = client.transaction();
      items.forEach((p, index) => {
        const sortOrder = (index + 1) * 10;
        transaction.patch(p._id, { ifRevisionID: p._rev, set: { sortOrder } });
        const draft = drafts.find(d => d._id === `drafts.${p._id}`);
        // Only synchronize order on existing drafts; never publish other draft edits.
        if (draft) transaction.patch(draft._id, { ifRevisionID: draft._rev, set: { sortOrder } });
      });
      const result = await transaction.commit({ visibility: 'sync', returnDocuments: true });
      const revisions = new Map(result.map(d => [d._id, d._rev]));
      const saved = items.map((p, index) => ({ ...p, sortOrder: (index + 1) * 10, _rev: revisions.get(p._id) ?? p._rev }));
      setAll([...all.filter(p => !saved.some(s => s._id === p._id)), ...saved]);
      setItems(saved);
      setMessage(scope === 'year'
        ? 'Order saved. Reload the public gallery to see the new order. No separate Publish step is needed.'
        : 'Order saved. No separate Publish step is needed. The website may take about a minute to update.');
    } catch (e) {
      setError(e instanceof Error && e.message.startsWith('These paintings') ? e.message : 'The order could not be saved. Your moves are still here. Try again, or reload if another editor has made changes.');
    } finally { setSaving(false); }
  }

  return (
    <section style={{ maxWidth: 1100, margin: '0 auto', padding: 20, fontFamily: 'system-ui, sans-serif', color: '#202124', background: '#fafafa', minHeight: '100%' }}>
      <h2 style={{ margin: '0 0 8px' }}>{title}</h2>
      <p>Move the paintings into the order you want, then select <strong>Save order</strong>. Use the arrows or drag a card onto another card.</p>
      {hiddenCount > 0 && <p style={{ fontSize: 13, color: '#555' }}>{hiddenCount} repeated image entries are hidden from this gallery and its ordering view. All original records remain under Edit One Gallery Painting.</p>}
      {scope === 'year' && showYearSelector && <div aria-label="Choose year" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '18px 0' }}>
        {years.map(y => <button key={y} type="button" aria-pressed={year === y} disabled={loading || saving || dirty} onClick={() => { setYear(y); setMessage(''); setError(''); }} style={{ ...button, background: year === y ? '#202124' : '#fff', color: year === y ? '#fff' : '#202124', opacity: dirty ? 0.6 : 1 }}>{y}</button>)}
      </div>}
      <div style={{ position: 'sticky', top: 0, zIndex: 2, background: '#fafafa', borderBottom: '1px solid #ddd', padding: '12px 0', display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <button type="button" disabled={!dirty || saving || loading} onClick={save} style={{ ...button, background: '#202124', color: 'white', opacity: !dirty || saving ? 0.5 : 1 }}>{saving ? 'Saving…' : 'Save order'}</button>
        {dirty ? <button type="button" disabled={saving} onClick={() => { setItems(baseline); setError(''); setMessage(''); }} style={button}>Undo moves</button> : <button type="button" disabled={saving || loading} onClick={() => { setReload(n => n + 1); setMessage(''); }} style={button}>Reload</button>}
        <span style={{ fontSize: 13 }}>{dirty ? 'Unsaved moves — save before switching years.' : `${items.length} paintings${scope === 'year' && year !== null ? ` · ${year}` : ''}`}</span>
      </div>
      <p role="status" aria-live="polite">{message}</p>
      {error && <p role="alert" style={{ color: '#a22222' }}>{error}</p>}
      {loading ? <p>Loading paintings…</p> : items.length === 0 ? <p>{emptyMessage}</p> :
        <ol style={{ listStyle: 'none', padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 210px), 1fr))', gap: 12 }}>
          {items.map((p, index) => <li key={p._id} draggable={!saving} onDragStart={e => { setDragId(p._id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', p._id); }} onDragEnd={() => setDragId(null)} onDragOver={e => { if (!saving && dragId) e.preventDefault(); }} onDrop={e => { e.preventDefault(); if (dragId) move(items.findIndex(i => i._id === dragId), index); setDragId(null); }} style={{ padding: 12, background: '#fff', border: '1px solid #ddd', borderRadius: 8, opacity: dragId === p._id ? 0.5 : 1 }}>
            <div style={{ fontSize: 13, marginBottom: 8 }}>Position {index + 1}</div>
            {p.imageUrl && <img src={`${p.imageUrl}?w=320&fit=max&auto=format`} alt={p.mainImageAlt || label(p)} draggable={false} style={{ width: '100%', height: 145, objectFit: 'contain', background: '#f4f4f4' }} loading="lazy" />}
            <p style={{ margin: '10px 0', minHeight: 40 }}>{label(p)}</p>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              <button type="button" style={button} disabled={saving || index === 0} aria-label={`Move ${label(p)} to first position`} onClick={() => move(index, 0)}>First</button>
              <button type="button" style={button} disabled={saving || index === 0} aria-label={`Move ${label(p)} earlier`} onClick={() => move(index, index - 1)}>↑</button>
              <button type="button" style={button} disabled={saving || index === items.length - 1} aria-label={`Move ${label(p)} later`} onClick={() => move(index, index + 1)}>↓</button>
              <button type="button" style={button} disabled={saving || index === items.length - 1} aria-label={`Move ${label(p)} to last position`} onClick={() => move(index, items.length - 1)}>Last</button>
            </div>
          </li>)}
        </ol>}
    </section>
  );
}
