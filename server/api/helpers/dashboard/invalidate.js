/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

// Tells the open dashboards that something they count has changed. It carries no
// data on purpose: whoever listens asks again, and is answered by what they may
// see at that moment.

module.exports = {
  sync: true,

  inputs: {
    boardIdOrIds: {
      type: 'json',
      required: true,
    },
  },

  fn(inputs) {
    _.uniq(_.castArray(inputs.boardIdOrIds)).forEach((boardId) => {
      sails.sockets.broadcast(`dashboard:${boardId}`, 'dashboardInvalidate', {});
    });
  },
};
