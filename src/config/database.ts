import dotenv from 'dotenv';
dotenv.config();

import { PrismaClient } from '@prisma/client';
import { parseDatabaseUrl } from '../utils/databaseUrlParser';

const databaseUrl = parseDatabaseUrl(process.env.DATABASE_URL);

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: databaseUrl,
    },
  },
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

export default prisma;

