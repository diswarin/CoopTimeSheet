import { describe, expect, it } from 'vitest';
import { findAccountForOauth } from './oauth';
import { UserAccount } from '../types';

const admin: UserAccount = {
  id: 'acc-super-1',
  username: 'admin',
  password: '1234',
  role: 'superadmin',
  displayName: 'Admin',
  email: 'diswarin4848@gmail.com',
};

describe('findAccountForOauth', () => {
  it('matches an existing account by provider id', () => {
    const linked: UserAccount = {
      ...admin,
      authProvider: 'google',
      providerUserId: 'sub-1',
    };
    expect(
      findAccountForOauth([linked], {
        provider: 'google',
        providerUserId: 'sub-1',
        name: 'Admin',
        linkLineBot: false,
      })?.id
    ).toBe('acc-super-1');
  });

  it('matches the seeded admin by Google email', () => {
    expect(
      findAccountForOauth([admin], {
        provider: 'google',
        providerUserId: 'sub-new',
        email: 'Diswarin4848@gmail.com',
        name: 'Diswarin',
        linkLineBot: false,
      })?.id
    ).toBe('acc-super-1');
  });

  it('does not match a LINE user who has no email', () => {
    expect(
      findAccountForOauth([admin], {
        provider: 'line',
        providerUserId: 'U123',
        name: 'LINE User',
        linkLineBot: true,
      })
    ).toBeUndefined();
  });
});
