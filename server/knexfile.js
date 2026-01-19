require('dotenv').config();

module.exports = {
  development: {
    client: 'mysql2',
    connection: {
      host: process.env.DB_HOST || '127.0.0.1',
      port: process.env.DB_PORT || 3309,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '123456',
      database: process.env.DB_NAME || 'expense_tracker'
    },
    migrations: {
      directory: './dist/database/migrations',  // Changed to dist
      tableName: 'knex_migrations'
    },
    seeds: {
      directory: './dist/database/seeds'
    }
  }
};