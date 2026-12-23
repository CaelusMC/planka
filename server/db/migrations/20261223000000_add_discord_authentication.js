/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

module.exports.up = async (knex) => {
  await knex.schema.alterTable('user_account', (table) => {
    // Snowflakes do not fit a JavaScript number, so they are text end to end
    table.text('discord_id');
    table.text('discord_username');
    table.text('discord_display_name');
    table.text('discord_avatar');
    table.text('discord_access_status');
    table.timestamp('discord_last_verified_at', true);

    table.unique('discord_id');
  });

  await knex.raw(`
    ALTER TABLE user_account ADD CONSTRAINT user_account_discord_access_status_check
      CHECK (discord_access_status IN ('authorized', 'disabled', 'unverified'));
  `);

  // Kept apart from the account, so that nothing that presents or broadcasts a
  // user can carry a token along
  return knex.schema.createTable('discord_credential', (table) => {
    /* Columns */

    table.bigInteger('id').primary().defaultTo(knex.raw('next_id()'));

    table.bigInteger('user_id').notNullable();

    table.text('access_token').notNullable();
    table.text('refresh_token').notNullable();
    table.timestamp('expires_at', true).notNullable();

    table.timestamp('created_at', true);
    table.timestamp('updated_at', true);

    /* Indexes */

    table.unique('user_id');
  });
};

module.exports.down = async (knex) => {
  await knex.schema.dropTable('discord_credential');

  await knex.raw(
    'ALTER TABLE user_account DROP CONSTRAINT user_account_discord_access_status_check;',
  );

  return knex.schema.alterTable('user_account', (table) => {
    table.dropUnique('discord_id');

    table.dropColumn('discord_id');
    table.dropColumn('discord_username');
    table.dropColumn('discord_display_name');
    table.dropColumn('discord_avatar');
    table.dropColumn('discord_access_status');
    table.dropColumn('discord_last_verified_at');
  });
};
