"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.up = up;
exports.down = down;
async function up(knex) {
    return knex.schema.createTable('expenses', (table) => {
        table.increments('id').primary();
        table.integer('user_id').unsigned().references('id').inTable('users').onDelete('CASCADE');
        table.decimal('amount', 10, 2).notNullable();
        table.string('description').notNullable();
        table.string('category').notNullable();
        table.date('date').notNullable();
        table.timestamp('created_at').defaultTo(knex.fn.now());
        table.timestamp('updated_at').defaultTo(knex.fn.now());
        table.index(['user_id', 'date']);
    });
}
async function down(knex) {
    return knex.schema.dropTable('expenses');
}
