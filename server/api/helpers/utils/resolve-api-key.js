/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

// The counterpart of `resolve-access-token` for `X-Api-Key`

module.exports = {
  inputs: {
    apiKey: {
      type: 'string',
      required: true,
    },
  },

  exits: {
    accessUnavailable: {},
  },

  async fn(inputs) {
    const user = await User.qm.getOneActiveByApiKeyHash(sails.helpers.utils.hash(inputs.apiKey));

    if (!user) {
      return null;
    }

    switch (await sails.helpers.discord.ensureAccess(user)) {
      case 'allowed':
        return user;
      case 'unavailable':
        throw 'accessUnavailable';
      default:
        return null;
    }
  },
};
