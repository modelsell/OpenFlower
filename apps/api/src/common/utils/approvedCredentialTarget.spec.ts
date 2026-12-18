import { approvedCredentialTarget } from './approvedCredentialTarget';

describe('production credential destinations', () => {
  const production = { NODE_ENV: 'production' };
  it('retains the verified regional origins and checks the full origin', () => {
    expect(approvedCredentialTarget('https://modelsell.cc/v1', 'modelsell', production)).toBe('https://modelsell.cc/v1');
    expect(() => approvedCredentialTarget('https://example.invalid/v1', 'modelsell', production)).toThrow();
    expect(() => approvedCredentialTarget('https://modelsell.cc:8443/v1', 'modelsell', production)).toThrow();
  });
  it('keeps a custom approval separate from platform credentials', () => {
    const env = { ...production, OPENFLOWER_CUSTOM_API_ORIGINS: 'https://example.invalid' };
    expect(approvedCredentialTarget('https://example.invalid/v1', 'custom', env)).toBe('https://example.invalid/v1');
    expect(() => approvedCredentialTarget('https://example.invalid/v1', 'mimo', env)).toThrow();
  });
});
