"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = void 0;
const knex_1 = __importDefault(require("knex"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
exports.db = (0, knex_1.default)({
    client: 'mysql2',
    connection: {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '3306'),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || 'password',
        database: process.env.DB_NAME || 'expense_tracker'
    },
    pool: {
        min: 2,
        max: 10
    }
});
// Test connection
exports.db.raw('SELECT 1')
    .then(() => console.log('Database connected successfully'))
    .catch(err => {
    console.error('Database connection failed:', err);
    process.exit(1);
});
