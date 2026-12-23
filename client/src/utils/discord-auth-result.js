/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

// What the server puts in the address when it returns the browser from Discord.
// Only codes from this list mean anything; anybody can write an address.

const MESSAGE_KEY_BY_ERROR_CODE = {
  accountDeactivated: 'common.discordAccountDeactivated',
  activeLimitReached: 'common.activeUsersLimitReached',
  cancelled: 'common.discordLoginCancelled',
  discordAccountAlreadyInUse: 'common.discordAccountAlreadyInUse',
  failed: 'common.discordLoginFailed',
  invalidState: 'common.discordLoginExpired',
  notAuthorized: 'common.discordNotAuthorized',
  notConfigured: 'common.discordLoginFailed',
  rateLimitExceeded: 'common.tooManyLoginAttempts',
  unavailable: 'common.discordUnavailable',
  userAlreadyLinked: 'common.discordAlreadyLinked',
};

export const getDiscordMessageKey = (errorCode) =>
  Object.hasOwn(MESSAGE_KEY_BY_ERROR_CODE, errorCode)
    ? MESSAGE_KEY_BY_ERROR_CODE[errorCode]
    : MESSAGE_KEY_BY_ERROR_CODE.failed;

export const parseDiscordAuthResult = (search) => {
  const params = new URLSearchParams(search);

  if (params.has('discordError')) {
    return { errorCode: params.get('discordError') };
  }

  if (params.get('discord') === 'complete') {
    return { isTicketIssued: true };
  }

  if (params.get('discordLinked') === 'true') {
    return { isLinked: true };
  }

  return null;
};
