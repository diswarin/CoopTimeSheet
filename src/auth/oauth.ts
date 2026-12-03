import { defaultBotServerUrl } from '../config/env';
import { AuthProvider, UserAccount } from '../types';

export interface OauthProfile {
  provider: AuthProvider;
  providerUserId: string;
  email?: string;
  name: string;
  pictureUrl?: string;
  linkLineBot: boolean;
}

export function oauthStartUrl(
  provider: AuthProvider,
  intent: 'login' | 'signup'
): string | null {
  if (!defaultBotServerUrl) return null;
  const url = new URL(`/auth/${provider}/start`, defaultBotServerUrl);
  url.searchParams.set('intent', intent);
  url.searchParams.set('return', window.location.origin);
  return url.toString();
}

export function findAccountForOauth(
  accounts: UserAccount[],
  profile: OauthProfile
): UserAccount | undefined {
  const byProvider = accounts.find(
    (account) =>
      account.authProvider === profile.provider &&
      account.providerUserId === profile.providerUserId
  );
  if (byProvider) return byProvider;
  const email = profile.email?.trim().toLowerCase();
  if (!email) return undefined;
  return accounts.find(
    (account) =>
      account.email?.trim().toLowerCase() === email ||
      account.username.trim().toLowerCase() === email
  );
}

export interface OauthCallback {
  ticket: string;
  error: string;
  intent: 'login' | 'signup';
}

let oauthCallback: OauthCallback | null | undefined;
let oauthTicketRequest: Promise<{ intent: 'login' | 'signup'; profile: OauthProfile }> | null = null;

export function readOauthCallback(): OauthCallback | null {
  if (oauthCallback !== undefined) return oauthCallback;
  const params = new URLSearchParams(window.location.search);
  const ticket = params.get('auth_ticket') || '';
  const error = params.get('auth_error') || '';
  if (!ticket && !error) {
    oauthCallback = null;
    return null;
  }
  oauthCallback = {
    ticket,
    error,
    intent: params.get('intent') === 'signup' ? 'signup' : 'login',
  };
  window.history.replaceState({}, '', window.location.pathname);
  return oauthCallback;
}

export function loadOauthTicket(
  ticket: string
): Promise<{ intent: 'login' | 'signup'; profile: OauthProfile }> {
  if (!oauthTicketRequest) {
    oauthTicketRequest = fetchOauthTicket(ticket);
  }
  return oauthTicketRequest;
}

export async function fetchOauthTicket(
  ticket: string
): Promise<{ intent: 'login' | 'signup'; profile: OauthProfile }> {
  if (!defaultBotServerUrl) {
    throw new Error('ยังไม่ได้ตั้งค่าเซิร์ฟเวอร์สำหรับยืนยันตัวตน');
  }
  const url = new URL(`/auth/ticket/${encodeURIComponent(ticket)}`, defaultBotServerUrl);
  const response = await fetch(url);
  const data = (await response.json()) as {
    ok?: boolean;
    error?: string;
    intent?: string;
    profile?: OauthProfile;
  };
  if (!response.ok || !data.ok || !data.profile?.providerUserId) {
    throw new Error(data.error || 'ยืนยันตัวตนไม่สำเร็จ');
  }
  const profile = data.profile;
  return {
    intent: data.intent === 'signup' ? 'signup' : 'login',
    profile: {
      provider: profile.provider === 'line' ? 'line' : 'google',
      providerUserId: profile.providerUserId,
      email: profile.email || undefined,
      name: profile.name || (profile.provider === 'line' ? 'ผู้ใช้ LINE' : 'ผู้ใช้ Google'),
      pictureUrl: profile.pictureUrl || undefined,
      linkLineBot: Boolean(profile.linkLineBot),
    },
  };
}
