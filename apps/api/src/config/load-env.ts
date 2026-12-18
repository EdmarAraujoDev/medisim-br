import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { config as loadDotenv } from 'dotenv';

if (!process.env.DATABASE_URL) {
  const candidatePaths = [
    resolve(process.cwd(), '.env'),
    resolve(process.cwd(), '../../.env'),
  ];
  const envPath = candidatePaths.find((candidate) => existsSync(candidate));
  if (envPath) {
    loadDotenv({ path: envPath });
  }
}
