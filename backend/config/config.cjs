require('dotenv').config();

const parseSsl = () =>
  String(process.env.DB_SSL || '').toLowerCase() === 'true'
    ? { require: true, rejectUnauthorized: false }
    : undefined;

const baseMySQL = {
  username: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || null,
  database: process.env.DB_NAME || 'worklx',
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  dialect: 'mysql',
  logging: false,
  dialectOptions: parseSsl() ? { ssl: parseSsl() } : {},
  define: {
    underscored: true,
    timestamps: true,
    charset: 'utf8mb4',
    collate: 'utf8mb4_unicode_ci',
  },
};

module.exports = {
  development: process.env.DATABASE_URL
    ? { use_env_variable: 'DATABASE_URL', ...baseMySQL }
    : baseMySQL,
  test: process.env.TEST_DATABASE_URL
    ? { use_env_variable: 'TEST_DATABASE_URL', ...baseMySQL }
    : {
        ...baseMySQL,
        database: process.env.TEST_DB_NAME || 'worklx_test',
      },
  production: process.env.DATABASE_URL || process.env.MYSQL_URL
    ? {
        use_env_variable: process.env.DATABASE_URL ? 'DATABASE_URL' : 'MYSQL_URL',
        ...baseMySQL,
        dialectOptions: {
          ssl:
            String(process.env.DB_SSL || 'true').toLowerCase() === 'true'
              ? { require: true, rejectUnauthorized: false }
              : undefined,
        },
      }
    : baseMySQL,
};
