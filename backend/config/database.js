const { Sequelize } = require('sequelize');

const buildSequelize = () => {
  const dialect = process.env.DB_DIALECT || 'mysql';

  // Isolated in-memory dialect ONLY when explicitly requested by the automated test runner
  if (dialect === 'sqlite' && process.env.NODE_ENV === 'test') {
    return new Sequelize({
      dialect: 'sqlite',
      storage: process.env.SQLITE_STORAGE || ':memory:',
      logging: false,
      define: {
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
      },
    });
  }

  const connectionUri = process.env.DATABASE_URL || process.env.MYSQL_URL;
  const useSsl = String(process.env.DB_SSL || '').toLowerCase() === 'true';

  const commonOptions = {
    dialect: 'mysql',
    logging: process.env.DB_LOGGING === 'true' ? console.log : false,
    pool: {
      max: Number(process.env.DB_POOL_MAX || 10),
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
    define: {
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      charset: 'utf8mb4',
      collate: 'utf8mb4_unicode_ci',
    },
    dialectOptions: useSsl
      ? {
          ssl: {
            require: true,
            rejectUnauthorized: false,
          },
        }
      : {},
  };

  if (connectionUri) {
    return new Sequelize(connectionUri, commonOptions);
  }

  return new Sequelize(
    process.env.DB_NAME || 'worklx',
    process.env.DB_USER || 'root',
    process.env.DB_PASSWORD || '',
    {
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      ...commonOptions,
    }
  );
};

const sequelize = buildSequelize();

let dbConnected = false;
let lastDbError = null;

const connectDB = async () => {
  try {
    await sequelize.authenticate();
    dbConnected = true;
    lastDbError = null;
    console.log(
      `[WORKLX DB] Connected to ${sequelize.getDialect().toUpperCase()} database (${sequelize.config.database})`
    );
    if (String(process.env.DB_SYNC_ALTER || '').toLowerCase() === 'true') {
      await sequelize.sync({ alter: true });
      console.log('[WORKLX DB] Schema synced (alter: true)');
    }
    return true;
  } catch (error) {
    dbConnected = false;
    lastDbError = error.message;
    console.error(`[WORKLX DB] Connection failed: ${error.message}`);
    console.error(
      '[WORKLX DB] Check DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD (or DATABASE_URL) and ensure MySQL is running.'
    );
    return false;
  }
};

const getDBStatus = () => ({
  connected: dbConnected,
  dialect: sequelize.getDialect(),
  database: sequelize.config.database,
  host: sequelize.config.host || (sequelize.getDialect() === 'sqlite' ? 'in-memory-test' : 'unknown'),
  error: dbConnected ? null : lastDbError,
});

module.exports = { sequelize, connectDB, getDBStatus };
