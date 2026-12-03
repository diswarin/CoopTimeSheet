export type AppEnvName = 'demo' | 'production';

function resolveIsDemo(): boolean {
  if (import.meta.env.VITE_APP_ENV === 'production') return false;
  const flag = import.meta.env.IS_DEMO;
  if (flag === 'false') return false;
  if (flag === 'true') return true;
  return true;
}

export const isDemo = resolveIsDemo();

export const appEnv: AppEnvName = isDemo ? 'demo' : 'production';

export const showDemoAccounts =
  (import.meta.env.VITE_SHOW_DEMO_ACCOUNTS ?? (isDemo ? 'true' : 'false')) === 'true';

export const defaultBotServerUrl =
  import.meta.env.VITE_BOT_SERVER_URL || (isDemo ? 'http://127.0.0.1:3001' : '');

export const defaultSheetsWebAppUrl = import.meta.env.VITE_GOOGLE_APPS_SCRIPT_URL || '';

export const googleLoginEnabled = false;
