import { parseMockAiMode } from './aiMode';

describe('document AI mode configuration', () => {
  it('accepts the supported mock scenarios', () => {
    expect(parseMockAiMode('success')).toBe('success');
    expect(parseMockAiMode('single_action')).toBe('single_action');
    expect(parseMockAiMode('empty')).toBe('empty');
    expect(parseMockAiMode('failure')).toBe('failure');
  });

  it('falls back to a safe successful fixture', () => {
    expect(parseMockAiMode('unexpected')).toBe('success');
    expect(parseMockAiMode(undefined)).toBe('success');
  });
});
