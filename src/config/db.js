const { env } = require("./env");
const { pool } = require("./postgres");

let PrismaClient;
let PrismaPg;

try {
  ({ PrismaClient } = require("@prisma/client"));
} catch (error) {
  if (error.code === "MODULE_NOT_FOUND") {
    console.warn(
      "Prisma client is not generated yet. Run `npm run prisma:generate` to enable database access."
    );
  } else {
    throw error;
  }
}

try {
  ({ PrismaPg } = require("@prisma/adapter-pg"));
} catch (error) {
  if (error.code === "MODULE_NOT_FOUND") {
    console.warn(
      "PostgreSQL adapter packages are missing. Install `@prisma/adapter-pg` and `pg` to enable database access."
    );
  } else {
    throw error;
  }
}

const adapter = pool && PrismaPg ? new PrismaPg(pool) : null;
const prisma = adapter && PrismaClient ? new PrismaClient({ adapter }) : null;

async function connectPrisma() {
  if (!prisma) {
    return;
  }

  await prisma.$connect();
}

async function disconnectPrisma() {
  if (!prisma) {
    if (pool) {
      await pool.end();
    }

    return;
  }

  await prisma.$disconnect();
  await pool.end();
}

module.exports = {
  pool,
  prisma,
  connectPrisma,
  disconnectPrisma,
};
