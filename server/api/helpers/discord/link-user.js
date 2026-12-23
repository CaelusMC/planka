/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const { buildProfileValues, encryptToken } = require('../../../utils/discord');

module.exports = {
  inputs: {
    user: {
      type: 'ref',
      required: true,
    },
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
    userAlreadyLinked: {},
    discordAccountAlreadyInUse: {},
  },

  async fn(inputs) {
    const { discordUser, tokens } = inputs;

    if (inputs.user.discordId && inputs.user.discordId !== discordUser.id) {
      throw 'userAlreadyLinked';
    }

    const linkedUser = await User.qm.getOneByDiscordId(discordUser.id);

    if (linkedUser && linkedUser.id !== inputs.user.id) {
      throw 'discordAccountAlreadyInUse';
    }

    let user;
    try {
      // The criteria repeat the first check, in case it was linked meanwhile
      ({ user } = await User.qm.updateOne(
        { id: inputs.user.id, discordId: inputs.user.discordId || null },
        {
          ...buildProfileValues(discordUser),
          discordId: discordUser.id,
          discordAccessStatus: User.DiscordAccessStatuses.AUTHORIZED,
          discordLastVerifiedAt: new Date().toISOString(),
        },
      ));
    } catch (error) {
      if (error.code === 'E_UNIQUE') {
        throw 'discordAccountAlreadyInUse';
      }

      throw error;
    }

    if (!user) {
      throw 'userAlreadyLinked';
    }

    await DiscordCredential.qm.createOrUpdateOne(user.id, {
      accessToken: encryptToken(tokens.accessToken),
      refreshToken: encryptToken(tokens.refreshToken),
      expiresAt: tokens.expiresAt,
    });

    sails.log.warn(`User ${user.id} was linked to a Discord account`);

    return user;
  },
};
