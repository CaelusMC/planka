/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/* eslint-disable no-console */

// Links an existing account to a Discord identity by hand, for whoever can no
// longer do it from their own settings, and undoes a link:
//
//   node db/link-discord-user.js <email or username> <Discord id>
//   node db/link-discord-user.js <email or username> --unlink
//
// The account gets in after the next Discord login, which checks the roles.

const initKnex = require('knex');

const knexfile = require('./knexfile');
const { isSnowflake } = require('../utils/discord');

const knex = initKnex(knexfile);

const EMPTY_VALUES = {
  discordId: null,
  discordUsername: null,
  discordDisplayName: null,
  discordAvatar: null,
  discordAccessStatus: null,
  discordLastVerifiedAt: null,
};

const run = async () => {
  const [emailOrUsername, action] = process.argv.slice(2);
  const isUnlinking = action === '--unlink';

  if (!emailOrUsername || (!isUnlinking && !isSnowflake(action))) {
    throw new Error(
      'Usage: node db/link-discord-user.js <email or username> <Discord id | --unlink>',
    );
  }

  await knex.transaction(async (trx) => {
    const user = await trx('user_account')
      .where(emailOrUsername.includes('@') ? 'email' : 'username', emailOrUsername.toLowerCase())
      .forUpdate()
      .first();

    if (!user) {
      throw new Error(`No account matches "${emailOrUsername}".`);
    }

    if (isUnlinking) {
      if (!user.discord_id) {
        throw new Error(`Account ${user.id} is not linked.`);
      }
    } else {
      if (user.discord_id) {
        throw new Error(`Account ${user.id} is already linked. Unlink it first.`);
      }

      const linkedUser = await trx('user_account').where('discord_id', action).first();

      if (linkedUser) {
        throw new Error(`That Discord id already belongs to account ${linkedUser.id}.`);
      }
    }

    await trx('user_account')
      .where('id', user.id)
      .update({
        ...EMPTY_VALUES,
        ...(!isUnlinking && {
          discordId: action,
          discordAccessStatus: 'unverified',
        }),
        updatedAt: new Date().toISOString(),
      });

    await trx('discord_credential').where('user_id', user.id).delete();

    await trx('session')
      .where('user_id', user.id)
      .whereNull('deleted_at')
      .update({ deletedAt: new Date().toISOString() });

    console.log(
      isUnlinking
        ? `Account ${user.id} is no longer linked to Discord.`
        : `Account ${user.id} is linked. It gets in with the next Discord login.`,
    );
  });
};

run()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => knex.destroy());
