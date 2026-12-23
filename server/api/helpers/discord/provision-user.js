/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const {
  buildPlaceholderEmail,
  buildProfileValues,
  buildUsernameCandidates,
  encryptToken,
} = require('../../../utils/discord');

// Called with an identity whose membership and roles have just been checked.
// Finds the account by Discord id and by nothing else: a matching name or email
// says nothing about who is signing in.

const createUser = async (discordUser, values) => {
  // eslint-disable-next-line no-restricted-syntax
  for (const username of buildUsernameCandidates(discordUser)) {
    let error;

    try {
      // A single insert, so there is never an account without its identity
      // eslint-disable-next-line no-await-in-loop
      const user = await sails.helpers.users.createOne.with({
        values: {
          ...values,
          username,
          discordId: discordUser.id,
          email: buildPlaceholderEmail(discordUser.id),
          role: User.Roles.BOARD_USER,
          name: values.discordDisplayName,
        },
        actorUser: {
          ...User.INTERNAL,
          name: 'Discord',
          email: buildPlaceholderEmail('login'),
        },
      });

      sails.log.warn(`User ${user.id} was created by a Discord login`);
      return user;
    } catch (createError) {
      error = createError;
    }

    if (error.code === 'activeLimitReached') {
      throw 'activeLimitReached';
    }

    // Two logins at once: the unique id let one of them through, and both of
    // them mean that account
    // eslint-disable-next-line no-await-in-loop
    const user = await User.qm.getOneByDiscordId(discordUser.id);

    if (user) {
      return user;
    }

    if (error.code !== 'usernameAlreadyInUse') {
      throw error;
    }
  }

  throw new Error('No username is available for the Discord account');
};

module.exports = {
  inputs: {
    discordUser: {
      type: 'ref',
      required: true,
    },
    tokens: {
      type: 'ref',
      required: true,
    },
  },

  exits: {
    accountDeactivated: {},
    activeLimitReached: {},
  },

  async fn(inputs) {
    const { discordUser, tokens } = inputs;

    const values = {
      ...buildProfileValues(discordUser),
      discordAccessStatus: User.DiscordAccessStatuses.AUTHORIZED,
      discordLastVerifiedAt: new Date().toISOString(),
    };

    let user = await User.qm.getOneByDiscordId(discordUser.id);

    if (!user) {
      user = await createUser(discordUser, { ...values });
    }

    if (user.isDeactivated) {
      throw 'accountDeactivated';
    }

    await DiscordCredential.qm.createOrUpdateOne(user.id, {
      accessToken: encryptToken(tokens.accessToken),
      refreshToken: encryptToken(tokens.refreshToken),
      expiresAt: tokens.expiresAt,
    });

    // The name follows Discord for as long as nobody has chosen another one here
    if (user.name === user.discordDisplayName && user.name !== values.discordDisplayName) {
      values.name = values.discordDisplayName;
    }

    if (values.name || user.discordAvatar !== values.discordAvatar) {
      return sails.helpers.users.updateOne.with({
        values,
        record: user,
        actorUser: user,
      });
    }

    ({ user } = await User.qm.updateOne(user.id, values));
    return user;
  },
};
