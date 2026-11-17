import type { MockAiMode } from './types';

export type DocumentAiMode = 'real' | 'mock';

export const DOCUMENT_AI_MODE: DocumentAiMode = process.env.EXPO_PUBLIC_DOCUMENT_AI_MODE?.trim().toLowerCase() === 'mock' ? 'mock' : 'real';

export function parseMockAiMode(value: unknown): MockAiMode {
  if (value === 'single_action' || value === 'empty' || value === 'failure') return value;
  return 'success';
}

export const DEFAULT_MOCK_AI_MODE = parseMockAiMode(process.env.EXPO_PUBLIC_DOCUMENT_AI_MOCK_SCENARIO?.trim().toLowerCase());
