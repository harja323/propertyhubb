const { PrismaClient } = require('@prisma/client');
const { PrismaLibSQL } = require('@prisma/adapter-libsql');
const { createClient } = require('@libsql/client');

// 1. Buat instance client libSQL terlebih dahulu
const libsql = createClient({
  url: process.env.DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

// 2. Masukkan instance client tersebut ke dalam adapter
const adapter = new PrismaLibSQL(libsql);

// 3. Inisialisasi Prisma dengan adapter
const prisma = new PrismaClient({
  adapter,
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

module.exports = prisma;