import { MAX_DOCUMENT_PAGES, type DocumentPage } from './types';

type DocumentScanResult = {
  pages: string[];
};

export type DocumentScanner = {
  scanDocumentAsync: () => Promise<DocumentScanResult | null | undefined>;
};

const DEFAULT_DIMENSION = 1;

/** Maps Expo Camera's cross-platform document-scan result into transient pages. */
export async function scanDocumentPages(
  scanner: DocumentScanner,
  existingPageCount = 0,
  capturedAt = new Date().toISOString(),
  pageLimit = MAX_DOCUMENT_PAGES,
): Promise<DocumentPage[]> {
  const remaining = Math.max(0, Math.min(pageLimit, MAX_DOCUMENT_PAGES - existingPageCount));
  if (remaining === 0) return [];

  const result = await scanner.scanDocumentAsync();
  const pageUris = result?.pages ?? [];

  return pageUris.slice(0, remaining).map((uri, index) => ({
    id: `page-${existingPageCount + index + 1}`,
    uri,
    width: DEFAULT_DIMENSION,
    height: DEFAULT_DIMENSION,
    format: 'jpg' as const,
    capturedAt,
  }));
}
