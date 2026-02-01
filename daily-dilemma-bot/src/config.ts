/**
 * Configuration loader - must be imported first to ensure env vars are loaded
 */
import { config } from 'dotenv';

// Load environment variables from .env file
config();

// Export configuration
export const BOT_TOKEN = process.env.BOT_TOKEN || '';
export const SUPABASE_URL = process.env.SUPABASE_URL || '';
export const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || '';
export const NODE_ENV = process.env.NODE_ENV || 'development';
export const NOTIFICATION_CRON = process.env.NOTIFICATION_CRON || '0 10 * * *';

// Validate required environment variables
const requiredEnvVars = [
  { name: 'BOT_TOKEN', value: BOT_TOKEN },
  { name: 'SUPABASE_URL', value: SUPABASE_URL },
  { name: 'SUPABASE_SERVICE_KEY', value: SUPABASE_SERVICE_KEY },
];

for (const { name, value } of requiredEnvVars) {
  if (!value) {
    console.error(`Error: ${name} environment variable is required`);
    console.error('Please check your .env file');
    process.exit(1);
  }
}

console.log('✅ Environment variables loaded successfully');
