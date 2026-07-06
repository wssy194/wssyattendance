/**
 * env.ts
 * -----------------------------------------------------------------------
 * Loads and validates process.env once at startup. Every other module
 * imports `env` from here instead of reading process.env directly, so we
 * get a single, typed, fail-fast source of configuration. If a required
 * variable is missing the process exits immediately with a clear message
 * instead of failing mysteriously later (e.g. a silent `undefined` JWT
 * secret that would make every signed token invalid).
 */
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function required(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === '') {
    // eslint-disable-next-line no-console
    console.error(`[config] Missing required environment variable: ${name}`);
    process.exit(1);
  }
  return value;
}

function optional(name: string, fallback: string): string {
  const value = process.env[name];
  return value && value.trim() !== '' ? value : fallback;
}

export const env = {
  nodeEnv: optional('NODE_ENV', 'development'),
  isProduction: optional('NODE_ENV', 'development') === 'production',
  port: parseInt(optional('PORT', '4000'), 10),
  apiBaseUrl: optional('API_BASE_URL', 'http://localhost:4000'),
  frontendUrl: optional('FRONTEND_URL', 'http://localhost:5173'),

  databaseUrl: required('DATABASE_URL'),
  supabaseUrl: required('SUPABASE_URL'),
  supabaseAnonKey: required('SUPABASE_ANON_KEY'),
  supabaseServiceRoleKey: required('SUPABASE_SERVICE_ROLE_KEY'),

  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: optional('JWT_EXPIRES_IN', '8h'),
  jwtRefreshSecret: required('JWT_REFRESH_SECRET'),
  jwtRefreshExpiresIn: optional('JWT_REFRESH_EXPIRES_IN', '7d'),
  bcryptSaltRounds: parseInt(optional('BCRYPT_SALT_ROUNDS', '12'), 10),

  tallyWebhookSecret: required('TALLY_WEBHOOK_SECRET'),

  officeStartTime: optional('OFFICE_START_TIME', '07:30'),
  officeEndTime: optional('OFFICE_END_TIME', '16:00'),
  gracePeriodMinutes: parseInt(optional('GRACE_PERIOD_MINUTES', '5'), 10),
  schoolTimezone: optional('SCHOOL_TIMEZONE', 'Africa/Accra'),

  authRateLimitWindowMinutes: parseInt(optional('AUTH_RATE_LIMIT_WINDOW_MINUTES', '15'), 10),
  authRateLimitMaxAttempts: parseInt(optional('AUTH_RATE_LIMIT_MAX_ATTEMPTS', '10'), 10),

  smtpHost: optional('SMTP_HOST', ''),
  smtpPort: parseInt(optional('SMTP_PORT', '587'), 10),
  smtpUser: optional('SMTP_USER', ''),
  smtpPassword: optional('SMTP_PASSWORD', ''),
  smtpFromName: optional('SMTP_FROM_NAME', 'Precious School Attendance System'),
  adminNotificationEmail: optional('ADMIN_NOTIFICATION_EMAIL', ''),

  corsAllowedOrigins: optional('CORS_ALLOWED_ORIGINS', 'http://localhost:5173').split(',').map((s) => s.trim()),
};
