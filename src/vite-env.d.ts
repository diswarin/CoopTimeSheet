/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_ENV: 'demo' | 'production';
  readonly VITE_SHOW_DEMO_ACCOUNTS: string;
  readonly VITE_BOT_SERVER_URL: string;
  readonly VITE_GOOGLE_APPS_SCRIPT_URL: string;
  readonly IS_DEMO: string;
}
