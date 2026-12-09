import yearCorrections from '../data/archive-year-corrections.json';
import preferredRecords from '../data/painting-image-preferences.json';

type ImageRecord = { _id: string; mainImage?: unknown };
type ArchiveRecord = ImageRecord & {
  year?: number;
  copyrightYear?: number | null;
  sortOrder?: number | null;
};
type YearCorrection = {
  asset: string;
  storedYear: number;
  archiveYear: number;
  storedCopyrightYear: number | null;
};

export function imageKey(item: ImageRecord): string | undefined {
  return (item.mainImage as { asset?: { _ref?: string } } | undefined)?.asset?._ref;
}

// Use the record selected in the archive audit.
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

const corrections: Record<string, YearCorrection> = yearCorrections;

export function archivePaintings<T extends ArchiveRecord>(items: T[]): T[] {
  const rows = uniquePaintingImages(items).map(item => {
    const correction = corrections[item._id];
    if (!correction || imageKey(item) !== correction.asset || item.year !== correction.storedYear) {
      return item;
    }
    const copyrightYear = item.copyrightYear === correction.storedCopyrightYear
      ? correction.archiveYear
      : item.copyrightYear;
    return { ...item, year: correction.archiveYear, copyrightYear };
  });

  // Reinsert corrected records into the same year and order visitors see in Studio.
  // Stable ties preserve the query's existing order.
  return rows.sort((a, b) =>
    (b.year ?? 0) - (a.year ?? 0) ||
    (a.sortOrder ?? Infinity) - (b.sortOrder ?? Infinity)
  );
}

export function movePainting<T>(items: T[], from: number, to: number): T[] {
  if (from < 0 || from >= items.length || to < 0 || to >= items.length || from === to) return items;
  const next = [...items];
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
}
