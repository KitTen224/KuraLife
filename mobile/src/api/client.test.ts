import { ApiError, userFacingError } from './client';

describe('API error normalization', () => {
  it('maps rate limiting to a retryable user message', () => {
    expect(userFacingError(new ApiError(429, 'AUTH_RATE_LIMITED', 'Rate limited'))).toContain('wait');
  });

  it('maps network failures without exposing request internals', () => {
    expect(userFacingError(new Error('NETWORK_ERROR'))).toContain('connect');
    expect(userFacingError(new Error('secret-token'))).not.toContain('secret-token');
  });
});
