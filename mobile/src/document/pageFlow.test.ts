import type { DocumentPage } from './types';
import { displayPageNumber, movePageById, selectPageAfterRemoval } from './pageFlow';

const page = (id: string): DocumentPage => ({ id, uri: `${id}.jpg`, width: 100, height: 100, format: 'jpg', capturedAt: '2026-11-10T00:00:00.000Z' });

describe('document page flow', () => {
  it('keeps display numbering one-based', () => {
    expect(displayPageNumber(0, 2)).toBe(1);
    expect(displayPageNumber(1, 2)).toBe(2);
    expect(displayPageNumber(0, 0)).toBeUndefined();
  });

  it('reorders the actual page array without changing page identity', () => {
    const pages = [page('a'), page('b'), page('c')];
    expect(movePageById(pages, 'b', 'down').map((item) => item.id)).toEqual(['a', 'c', 'b']);
    expect(movePageById(pages, 'a', 'up')).toBe(pages);
  });

  it('selects a valid neighbour after removal', () => {
    const pages = [page('a'), page('b'), page('c')];
    expect(selectPageAfterRemoval(pages, 'b')).toBe('c');
    expect(selectPageAfterRemoval(pages, 'c')).toBe('b');
    expect(selectPageAfterRemoval([page('a')], 'a')).toBeUndefined();
  });
});
