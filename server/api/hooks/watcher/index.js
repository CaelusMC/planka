/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/**
 * watcher hook
 *
 * @description :: A hook definition. Extends Sails by adding shadow routes, implicit actions,
 *                 and/or initialization logic.
 * @docs        :: https://sailsjs.com/docs/concepts/extending-sails/hooks
 */

module.exports = function defineWatcherHook(sails) {
  const checkSocketConnectionsToLogout = () => {
    [...sails.io.sockets.adapter.rooms.keys()].forEach((room) => {
      if (!room.startsWith('@accessToken:')) {
        return;
      }

      const accessToken = room.split(':')[1];

      try {
        sails.helpers.utils.verifyJwtToken(accessToken);
      } catch (error) {
        sails.sockets.broadcast(room, 'logout');
        sails.sockets.leaveAll(room);
      }
    });
  };

  // A page that is only being looked at sends nothing, so its sockets would
  // outlive the membership they were opened with
  const checkDiscordAccess = async () => {
    const { rooms } = sails.io.sockets.adapter;

    const userIds = [...rooms.keys()]
      .filter((room) => room.startsWith('@user:'))
      .map((room) => room.split(':')[1]);

    if (userIds.length === 0) {
      return;
    }

    const users = await User.qm.getByIds(userIds, { withDeactivated: false });

    // eslint-disable-next-line no-restricted-syntax
    for (const user of users) {
      const room = `@user:${user.id}`;

      // One at a time: Discord counts these against the whole server
      // eslint-disable-next-line no-await-in-loop
      const access = user.discordId ? await sails.helpers.discord.ensureAccess(user) : 'allowed';

      if (access === 'denied') {
        sails.sockets.broadcast(room, 'logout');
        sails.sockets.leaveAll(room);
      } else if (access === 'unavailable') {
        // Closing the transport rather than the socket makes the client come
        // back by itself, and nothing reaches it until it may have it again
        [...(rooms.get(room) || [])].forEach((socketId) => {
          const socket = sails.io.sockets.sockets.get(socketId);

          if (socket) {
            socket.conn.close();
          }
        });
      }
    }
  };

  let isCheckingDiscordAccess = false;

  const checkDiscordAccessOnce = async () => {
    if (isCheckingDiscordAccess) {
      return;
    }

    isCheckingDiscordAccess = true;

    try {
      await checkDiscordAccess();
    } catch (error) {
      sails.log.error(error);
    } finally {
      isCheckingDiscordAccess = false;
    }
  };

  return {
    /**
     * Runs when this Sails app loads/lifts.
     */

    async initialize() {
      sails.log.info('Initializing custom hook (`watcher`)');

      setInterval(checkSocketConnectionsToLogout, 60 * 1000);

      // Often enough for the half-life renewal in `ensure-access` to come round
      // before the last verification runs out
      setInterval(
        checkDiscordAccessOnce,
        (sails.config.custom.discordMembershipRecheckSeconds * 1000) / 5,
      );
    },
  };
};
