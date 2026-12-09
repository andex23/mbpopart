# Gallery maintenance update — 9 December 2026

## Reordering

Open Studio → Paintings → 1. Arrange Paintings. Choose a year, move image cards with First / arrows / Last or drag and drop, then press Save order. Saving updates the published order directly; there is no separate Publish step. The public page can take about a minute to refresh. Undo moves restores the last loaded order. Save or undo before changing years.

The numeric sort field on an individual painting is read-only. Existing drafts have only their sortOrder field synchronized so a later publication does not restore the previous order. Saving is atomic and revision guarded; conflicting edits cause an error instead of overwriting someone else's work. Available page ordering uses the same controls and still shares the existing sortOrder field with the year archive.

## Duplicate image display

The audit found 82 pairs sharing exactly the same Sanity image asset among 486 public archive records. 70 pairs have conflicting years. No records or assets were deleted or archived.

The archive review traced the disputed Sanity IDs back to their original image URLs using the same ID calculation as the import. All 70 had a dated painting title and caption. In 54 cases the original image folder agreed with that date. For Someday the original Available listing named the exact uploaded file and gave the same date as the archive. Of those 55 supported dates, three were already displayed. The gallery and Arrange Paintings now use the matching record for 45 more. Seven dates use an archive display correction tied to the document, image and imported year. This keeps existing sale information, including the sold status for Someday. A subsequent edit to the document year takes precedence. Reordering saves only the order.

The [15 paintings for review](painting-years-for-review.csv) have conflicting dates on the original site itself. The public selection for those pairs is unchanged pending Michel’s confirmation. This review did not rewrite Sanity documents. All originals remain available in Studio.

## Happy Client photos

Photo URLs ignore saved Sanity image crops and request an uncropped width-limited image. Thumbnail frames use contain instead of cover, preserving faces and the entire photo. Opening a photo still displays it in the existing full-image viewer.

## Checks

Run `node --test tests/gallery-maintenance.cjs`, `npx tsc --noEmit`, and `npm run build`.
