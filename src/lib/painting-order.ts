import preferredRecords from '../data/painting-image-preferences.json';

type ImageRecord = { _id: string; mainImage?: unknown };

export function imageKey(item: ImageRecord): string | undefined {
  return (item.mainImage as { asset?: { _ref?: string } } | undefined)?.asset?._ref;
}

// Keep the most recently edited record identified during the duplicate audit.
// This fixed preference prevents saving a new order from changing the chosen year.
// Other records remain in Sanity for reviewing conflicting titles, years and status.
export function uniquePaintingImages<T extends ImageRecord>(items: T[]): T[] {
  const preferences = preferredRecords as Record<string, string>;
  const available = new Set(items.map(item => item._id));
  const seen = new Set<string>();
  return items.filter(item => {
    const key = imageKey(item);
    if (!key) return true;
    const preferred = preferences[key];
    if (preferred && available.has(preferred) && item._id !== preferred) return false;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function movePainting<T>(items: T[], from: number, to: number): T[] {
  if (from < 0 || from >= items.length || to < 0 || to >= items.length || from === to) return items;
  const next = [...items];
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
}
