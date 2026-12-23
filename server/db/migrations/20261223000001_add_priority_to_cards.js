/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

module.exports.up = async (knex) => {
  await knex.schema.alterTable('card', (table) => {
    table.text('priority');
  });

  return knex.raw(`
    ALTER TABLE card ADD CONSTRAINT card_priority_check
      CHECK (priority IN ('urgent', 'high', 'medium', 'low'));
  `);
};

module.exports.down = (knex) =>
  knex.schema.alterTable('card', (table) => {
    // Takes the constraint along
    table.dropColumn('priority');
  });
