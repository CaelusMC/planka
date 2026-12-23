/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

// Ends everything that is live for the account and leaves the account itself,
// its history and its API key alone. A later Discord login that passes the
// checks puts the status back.

module.exports = {
  inputs: {
    user: {
      type: 'ref',
      required: true,
    },
    status: {
      type: 'string',
      isIn: ['disabled', 'unverified'],
      required: true,
    },
  },

  async fn(inputs) {
    const { user } = inputs;

    await User.qm.updateOne(
      { id: user.id, discordId: user.discordId },
      { discordAccessStatus: inputs.status },
    );

    await DiscordCredential.qm.delete({ userId: user.id });
    await sails.helpers.sessions.invalidateAllForUser(user.id);

    // Sockets opened with an API key have no session to be found by
    sails.sockets.broadcast(`@user:${user.id}`, 'logout');
    sails.sockets.leaveAll(`@user:${user.id}`);

    sails.log.warn(`Discord access of user ${user.id} is now "${inputs.status}"`);
  },
};
