import crypto from 'node:crypto';
import type { Express, Request, Response } from 'express';

export type OauthProvider = 'google' | 'line';

export interface OauthProfile {
  provider: OauthProvider;
  providerUserId: string;
  email?: string;
  name: string;
  pictureUrl?: string;
  linkLineBot: boolean;
}

interface PendingAuth {
  provider: OauthProvider;
  intent: 'login' | 'signup';
  returnOrigin: string;
  expiresAt: number;
}

interface PendingTicket {
  intent: 'login' | 'signup';
  profile: OauthProfile;
  expiresAt: number;
}

const states = new Map<string, PendingAuth>();
const tickets = new Map<string, PendingTicket>();

function prune(now = Date.now()): void {
  for (const [key, value] of states) {
    if (value.expiresAt <= now) states.delete(key);
  }
  for (const [key, value] of tickets) {
    if (value.expiresAt <= now) tickets.delete(key);
  }
}

export function isAllowedReturnOrigin(origin: string, webAppUrl: string): boolean {
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    return false;
  }
  if (url.origin !== origin || url.username || url.password) return false;
  const local =
    (url.protocol === 'http:' || url.protocol === 'https:') &&
    (url.hostname === 'localhost' || url.hostname === '127.0.0.1');
  if (local) return true;
  if (!webAppUrl) return false;
  try {
    return new URL(webAppUrl).origin === url.origin;
  } catch {
    return false;
  }
}

function webAppUrl(): string {
  return (process.env.WEB_APP_URL || 'http://localhost:5173').replace(/\/$/, '');
}

function publicBase(): string {
  return (process.env.OAUTH_PUBLIC_URL || `http://127.0.0.1:${process.env.PORT || 3001}`).replace(
    /\/$/,
    ''
  );
}

function fallbackOrigin(requested: string): string {
  if (isAllowedReturnOrigin(requested, webAppUrl())) return requested;
  try {
    return new URL(webAppUrl()).origin;
  } catch {
    return 'http://localhost:5173';
  }
}

function lineCredentials(): { id: string; secret: string } {
  const id = process.env.LINE_LOGIN_CHANNEL_ID || process.env.LINE_CHANNEL_ID || '';
  const secret = process.env.LINE_LOGIN_CHANNEL_SECRET || process.env.LINE_CHANNEL_SECRET || '';
  return { id, secret };
}

export function oauthProviderStatus(): { google: boolean; line: boolean } {
  const line = lineCredentials();
  return {
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    line: Boolean(line.id && line.secret),
  };
}

function redirectWithError(res: Response, origin: string, message: string, intent: string): void {
  const url = new URL(origin);
  url.searchParams.set('auth_error', message.slice(0, 180));
  url.searchParams.set('intent', intent === 'signup' ? 'signup' : 'login');
  res.redirect(url.toString());
}

function issueTicket(intent: 'login' | 'signup', profile: OauthProfile): string {
  prune();
  const id = crypto.randomBytes(24).toString('hex');
  tickets.set(id, { intent, profile, expiresAt: Date.now() + 5 * 60 * 1000 });
  return id;
}

function takeTicket(id: string): PendingTicket | undefined {
  prune();
  const ticket = tickets.get(id);
  if (!ticket) return undefined;
  tickets.delete(id);
  if (ticket.expiresAt <= Date.now()) return undefined;
  return ticket;
}

async function readJson(response: globalThis.Response): Promise<Record<string, unknown>> {
  const data = (await response.json()) as unknown;
  return data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

async function exchangeGoogle(code: string, redirectUri: string): Promise<OauthProfile> {
  const body = new URLSearchParams({
    code,
    client_id: process.env.GOOGLE_CLIENT_ID || '',
    client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
    redirect_uri: redirectUri,
    grant_type: 'authorization_code',
  });
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const token = await readJson(tokenResponse);
  const accessToken = text(token.access_token);
  if (!tokenResponse.ok || !accessToken) {
    throw new Error(text(token.error_description) || 'Google ปฏิเสธการยืนยันตัวตน');
  }
  const profileResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const profile = await readJson(profileResponse);
  const providerUserId = text(profile.sub);
  if (!profileResponse.ok || !providerUserId) {
    throw new Error('อ่านโปรไฟล์ Google ไม่สำเร็จ');
  }
  const email = text(profile.email);
  return {
    provider: 'google',
    providerUserId,
    email: email || undefined,
    name: text(profile.name) || email || 'ผู้ใช้ Google',
    pictureUrl: text(profile.picture) || undefined,
    linkLineBot: false,
  };
}

function jwtPayload(jwt: string): Record<string, unknown> {
  const part = jwt.split('.')[1];
  if (!part) return {};
  try {
    const json = Buffer.from(part, 'base64url').toString('utf8');
    const data = JSON.parse(json) as unknown;
    return data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

async function exchangeLine(code: string, redirectUri: string): Promise<OauthProfile> {
  const { id, secret } = lineCredentials();
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
    client_id: id,
    client_secret: secret,
  });
  const tokenResponse = await fetch('https://api.line.me/oauth2/v2.1/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const token = await readJson(tokenResponse);
  const accessToken = text(token.access_token);
  if (!tokenResponse.ok || !accessToken) {
    throw new Error(text(token.error_description) || 'LINE ปฏิเสธการยืนยันตัวตน');
  }
  const profileResponse = await fetch('https://api.line.me/v2/profile', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  const profile = await readJson(profileResponse);
  const providerUserId = text(profile.userId);
  if (!profileResponse.ok || !providerUserId) {
    throw new Error('อ่านโปรไฟล์ LINE ไม่สำเร็จ');
  }
  const idToken = text(token.id_token);
  const email = idToken ? text(jwtPayload(idToken).email) : '';
  const loginChannelId = process.env.LINE_LOGIN_CHANNEL_ID || process.env.LINE_CHANNEL_ID || '';
  return {
    provider: 'line',
    providerUserId,
    email: email || undefined,
    name: text(profile.displayName) || 'ผู้ใช้ LINE',
    pictureUrl: text(profile.pictureUrl) || undefined,
    linkLineBot: Boolean(loginChannelId) && loginChannelId === (process.env.LINE_CHANNEL_ID || ''),
  };
}

function startAuth(req: Request, res: Response, provider: OauthProvider): void {
  const intent = req.query.intent === 'signup' ? 'signup' : 'login';
  const returnOrigin = fallbackOrigin(typeof req.query.return === 'string' ? req.query.return : '');
  const status = oauthProviderStatus();
  if (provider === 'google') {
    redirectWithError(res, returnOrigin, 'ปิดการเข้าสู่ระบบด้วย Google ไว้ก่อน', intent);
    return;
  }
  if (provider === 'line' && !status.line) {
    redirectWithError(res, returnOrigin, 'ยังไม่ได้ตั้งค่า LINE Login', intent);
    return;
  }

  prune();
  const state = crypto.randomBytes(24).toString('hex');
  states.set(state, {
    provider,
    intent,
    returnOrigin,
    expiresAt: Date.now() + 10 * 60 * 1000,
  });
  const redirectUri = `${publicBase()}/auth/${provider}/callback`;

  if (provider === 'google') {
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID || '');
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('scope', 'openid email profile');
    url.searchParams.set('state', state);
    url.searchParams.set('prompt', 'select_account');
    res.redirect(url.toString());
    return;
  }

  const url = new URL('https://access.line.me/oauth2/v2.1/authorize');
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', lineCredentials().id);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('scope', 'profile openid');
  url.searchParams.set('state', state);
  res.redirect(url.toString());
}

async function finishAuth(req: Request, res: Response, provider: OauthProvider): Promise<void> {
  const stateId = typeof req.query.state === 'string' ? req.query.state : '';
  const pending = states.get(stateId);
  states.delete(stateId);
  const returnOrigin = pending?.returnOrigin || fallbackOrigin('');
  const intent = pending?.intent || 'login';
  if (!pending || pending.provider !== provider || pending.expiresAt <= Date.now()) {
    redirectWithError(res, returnOrigin, 'คำขอยืนยันตัวตนหมดอายุ ลองใหม่อีกครั้ง', intent);
    return;
  }
  const providerError = typeof req.query.error === 'string' ? req.query.error : '';
  if (providerError) {
    redirectWithError(res, returnOrigin, 'ยกเลิกการยืนยันตัวตน หรือผู้ให้บริการปฏิเสธ', intent);
    return;
  }
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  if (!code) {
    redirectWithError(res, returnOrigin, 'ไม่ได้รับรหัสยืนยันตัวตน', intent);
    return;
  }
  try {
    const redirectUri = `${publicBase()}/auth/${provider}/callback`;
    const profile =
      provider === 'google'
        ? await exchangeGoogle(code, redirectUri)
        : await exchangeLine(code, redirectUri);
    const ticket = issueTicket(intent, profile);
    const url = new URL(returnOrigin);
    url.searchParams.set('auth_ticket', ticket);
    url.searchParams.set('intent', intent);
    res.redirect(url.toString());
  } catch (error) {
    const message = error instanceof Error ? error.message : 'ยืนยันตัวตนไม่สำเร็จ';
    redirectWithError(res, returnOrigin, message, intent);
  }
}

export function registerOauthRoutes(app: Express): void {
  app.get('/auth/google/start', (req, res) => startAuth(req, res, 'google'));
  app.get('/auth/line/start', (req, res) => startAuth(req, res, 'line'));
  app.get('/auth/google/callback', (req, res) => {
    void finishAuth(req, res, 'google');
  });
  app.get('/auth/line/callback', (req, res) => {
    void finishAuth(req, res, 'line');
  });
  app.get('/auth/ticket/:ticket', (req, res) => {
    const id = String(req.params.ticket || '');
    const ticket = takeTicket(id);
    if (!ticket) {
      res.status(404).json({ ok: false, error: 'รหัสยืนยันตัวตนหมดอายุ ลองใหม่อีกครั้ง' });
      return;
    }
    res.json({ ok: true, intent: ticket.intent, profile: ticket.profile });
  });
}
