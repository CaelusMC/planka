/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import socket from './socket';

/* Actions */

const getDashboard = (data, headers) => socket.get('/dashboard', data, headers);

export default {
  getDashboard,
};
