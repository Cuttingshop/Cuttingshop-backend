const { Pool } = require("pg");

const { env } = require("./env");

const poolConfig = !env.hasDatabaseConfig
  ? null
  : env.databaseUrl
  ? {
      connectionString: env.databaseUrl,
      ssl: env.dbSsl ? { rejectUnauthorized: false } : false,
    }
  : {
      host: env.dbHost,
      port: env.dbPort,
      database: env.dbName,
      user: env.dbUser,
      password: env.dbPassword,
      ssl: env.dbSsl ? { rejectUnauthorized: false } : false,
    };

const pool = poolConfig ? new Pool(poolConfig) : null;

module.exports = {
  pool,
};
