import type { DocumentPage } from './types';

export function movePageById(pages: DocumentPage[], pageId: string, direction: 'up' | 'down') {
  const index = pages.findIndex((page) => page.id === pageId);
  const target = direction === 'up' ? index - 1 : index + 1;
  if (index < 0 || target < 0 || target >= pages.length) return pages;
  const current = pages[index];
  const targetPage = pages[target];
  if (!current || !targetPage) return pages;
  const next = [...pages];
  next[index] = targetPage;
  next[target] = current;
  return next;
}

export function selectPageAfterRemoval(pages: DocumentPage[], removedPageId: string) {
  const index = pages.findIndex((page) => page.id === removedPageId);
  if (index < 0) return pages[0]?.id;
  return pages[index + 1]?.id || pages[index - 1]?.id;
}

export function displayPageNumber(index: number, total: number) {
  if (total <= 0 || index < 0) return undefined;
  return Math.min(index + 1, total);
}
