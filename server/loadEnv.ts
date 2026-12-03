import dotenv from 'dotenv';

dotenv.config({ path: '.env' });

function resolveAppEnv(): 'demo' | 'production' {
  if (process.env.IS_DEMO === 'true') return 'demo';
  if (process.env.IS_DEMO === 'false') return 'production';
  return process.env.APP_ENV === 'production' ? 'production' : 'demo';
}

export const APP_ENV = resolveAppEnv();

dotenv.config({ path: `.env.${APP_ENV}` });
