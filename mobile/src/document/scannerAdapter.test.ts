import { scanDocumentPages, type DocumentScanner } from './scannerAdapter';

const scanner = (result: Awaited<ReturnType<DocumentScanner['scanDocumentAsync']>>): DocumentScanner => ({
  scanDocumentAsync: jest.fn().mockResolvedValue(result),
});

describe('document scanner adapter', () => {
  it('maps ordered page URIs to jpg pages and preserves capturedAt', async () => {
    const pages = await scanDocumentPages(
      scanner({ pages: ['file:///one', 'file:///two'] }),
      0,
      '2026-11-12T00:00:00.000Z',
    );

    expect(pages).toEqual([
      { id: 'page-1', uri: 'file:///one', width: 1, height: 1, format: 'jpg', capturedAt: '2026-11-12T00:00:00.000Z' },
      { id: 'page-2', uri: 'file:///two', width: 1, height: 1, format: 'jpg', capturedAt: '2026-11-12T00:00:00.000Z' },
    ]);
  });

  it('enforces the ten-page limit using existing pages', async () => {
    const pages = await scanDocumentPages(
      scanner({ pages: Array.from({ length: 4 }, (_, index) => `file:///${index}`) }),
      8,
      'now',
    );

    expect(pages.map((page) => page.uri)).toEqual(['file:///0', 'file:///1']);
    expect(await scanDocumentPages(scanner({ pages: ['file:///ignored'] }), 10, 'now')).toEqual([]);
  });

  it('treats cancellation and empty results as no pages', async () => {
    expect(await scanDocumentPages(scanner(null), 0, 'now')).toEqual([]);
    expect(await scanDocumentPages(scanner({ pages: [] }), 0, 'now')).toEqual([]);
  });

  it('keeps the scanner page order', async () => {
    const pages = await scanDocumentPages(
      scanner({ pages: ['file:///a', 'file:///b', 'file:///c'] }),
      2,
      'now',
    );

    expect(pages.map((page) => page.id)).toEqual(['page-3', 'page-4', 'page-5']);
    expect(pages.map((page) => page.uri)).toEqual(['file:///a', 'file:///b', 'file:///c']);
  });

  it('limits add-page scans to one page without changing the existing batch count', async () => {
    const pages = await scanDocumentPages(
      scanner({ pages: ['file:///new-one', 'file:///unexpected-two'] }),
      3,
      'now',
      1,
    );

    expect(pages.map((page) => page.uri)).toEqual(['file:///new-one']);
    expect(pages[0]?.id).toBe('page-4');
  });
});
