import { DOCUMENT_TYPES } from './types';

describe('document preparation guide', () => {
  it('provides a manual cover example for every selectable document type', () => {
    expect(DOCUMENT_TYPES.length).toBeGreaterThan(0);
    DOCUMENT_TYPES.forEach((option) => {
      expect(option.label).not.toHaveLength(0);
      expect(option.maskFields.length).toBeGreaterThan(0);
    });
  });
});
