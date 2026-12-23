/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import http from './http';

/* Actions */

const exchangeDiscordTicket = (headers) => http.post('/auth/discord/exchange', undefined, headers);

const linkDiscordAccount = (headers) => http.post('/auth/discord/link', undefined, headers);

export default {
  exchangeDiscordTicket,
  linkDiscordAccount,
};
