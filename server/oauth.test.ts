import { describe, expect, it } from 'vitest';
import { isAllowedReturnOrigin } from './oauth';

describe('isAllowedReturnOrigin', () => {
  it('allows local vite origins and the configured site', () => {
    expect(isAllowedReturnOrigin('http://localhost:5173', 'https://coop.mrdiswarin.com')).toBe(true);
    expect(isAllowedReturnOrigin('http://127.0.0.1:5173', 'https://coop.mrdiswarin.com')).toBe(true);
    expect(isAllowedReturnOrigin('https://coop.mrdiswarin.com', 'https://coop.mrdiswarin.com')).toBe(
      true
    );
  });

  it('rejects other sites and origins that include a path', () => {
    expect(isAllowedReturnOrigin('https://evil.example', 'https://coop.mrdiswarin.com')).toBe(false);
    expect(isAllowedReturnOrigin('http://localhost.evil.com', 'https://coop.mrdiswarin.com')).toBe(
      false
    );
    expect(
      isAllowedReturnOrigin('http://localhost:5173/phish', 'https://coop.mrdiswarin.com')
    ).toBe(false);
  });
});
