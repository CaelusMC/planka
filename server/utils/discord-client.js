/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const { ProxyAgent } = require('undici');

const { isSnowflake } = require('./discord');

const REQUEST_TIMEOUT = 5000;

// A pause short enough to sit out inside the request that ran into it. Anything
// longer is remembered, and until it is over nobody asks again.
const MAX_INLINE_RETRY_DELAY = 1500;
const DEFAULT_RETRY_DELAY = 500;

// What Discord answers for a guild the user is not in
const NOT_MEMBER_CODES = [10004, 10007];

const ErrorTypes = {
  // Nothing was learned: network, timeout, 5xx, rate limit
  UNAVAILABLE: 'unavailable',
  // The code or the token is no longer good
  INVALID_TOKEN: 'invalidToken',
  NOT_MEMBER: 'notMember',
};

class DiscordError extends Error {
  constructor(type, message) {
    super(message);

    this.name = 'DiscordError';
    this.type = type;
  }
}

let blockedUntil = 0;

const delay = (ms) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const getRetryDelay = (response, body) => {
  const seconds = Number(response.headers.get('retry-after') || (body && body.retry_after));

  return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : DEFAULT_RETRY_DELAY;
};

// Bodies and tokens never reach the messages: they end up in the log
const request = async (path, options, isRetry = false) => {
  if (Date.now() < blockedUntil) {
    throw new DiscordError(ErrorTypes.UNAVAILABLE, 'Rate limited by Discord');
  }

  const { baseUrl, version, discordApiBaseUrl, outgoingProxy } = sails.config.custom;

  let response;
  let body;

  try {
    response = await fetch(`${discordApiBaseUrl}${path}`, {
      ...options,
      headers: {
        ...options.headers,
        'User-Agent': `DiscordBot (${baseUrl}, ${version})`,
      },
      redirect: 'error',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT),
      dispatcher: outgoingProxy ? new ProxyAgent(outgoingProxy) : undefined,
    });

    body = await response.json().catch(() => null);
  } catch (error) {
    throw new DiscordError(ErrorTypes.UNAVAILABLE, `Discord is unreachable (${error.name})`);
  }

  if (response.ok && body) {
    return body;
  }

  const { status } = response;

  if (status === 429 || status >= 500 || response.ok) {
    const retryDelay = status === 429 ? getRetryDelay(response, body) : DEFAULT_RETRY_DELAY;

    if (!isRetry && retryDelay <= MAX_INLINE_RETRY_DELAY) {
      await delay(retryDelay);
      return request(path, options, true);
    }

    if (status === 429) {
      blockedUntil = Date.now() + retryDelay;
    }

    throw new DiscordError(ErrorTypes.UNAVAILABLE, `Discord answered with status ${status}`);
  }

  if (status === 404 && body && NOT_MEMBER_CODES.includes(body.code)) {
    throw new DiscordError(ErrorTypes.NOT_MEMBER, 'Not a member of the guild');
  }

  // A 403 without a code of the API comes from the network in front of it and
  // says something about this server, not about the user
  if (
    status === 401 ||
    (status === 403 && body && body.code) ||
    (body && body.error === 'invalid_grant')
  ) {
    // Also what a wrong client secret looks like, and then nothing can be said
    // about the user
    if (body && body.error === 'invalid_client') {
      throw new DiscordError(ErrorTypes.UNAVAILABLE, 'Discord rejected the client credentials');
    }

    throw new DiscordError(ErrorTypes.INVALID_TOKEN, `Discord answered with status ${status}`);
  }

  throw new DiscordError(ErrorTypes.UNAVAILABLE, `Discord answered with status ${status}`);
};

const requestTokens = async (params) => {
  const { discordClientId, discordClientSecret } = sails.config.custom;

  const body = await request('/oauth2/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${discordClientId}:${discordClientSecret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams(params).toString(),
  });

  if (!body.access_token || !body.refresh_token || !Number.isFinite(body.expires_in)) {
    throw new DiscordError(ErrorTypes.UNAVAILABLE, 'Unexpected token response from Discord');
  }

  return {
    accessToken: body.access_token,
    refreshToken: body.refresh_token,
    expiresAt: new Date(Date.now() + body.expires_in * 1000).toISOString(),
  };
};

const exchangeCode = (code, codeVerifier) =>
  requestTokens({
    code,
    grant_type: 'authorization_code',
    redirect_uri: sails.config.custom.discordRedirectUri,
    code_verifier: codeVerifier,
  });

const refreshTokens = (refreshToken) =>
  requestTokens({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });

const getUser = async (accessToken) => {
  const user = await request('/users/@me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!isSnowflake(user.id) || typeof user.username !== 'string' || !user.username) {
    throw new DiscordError(ErrorTypes.UNAVAILABLE, 'Unexpected user response from Discord');
  }

  return user;
};

const getMember = (accessToken) =>
  request(`/users/@me/guilds/${sails.config.custom.discordGuildId}/member`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

module.exports = {
  ErrorTypes,
  DiscordError,

  exchangeCode,
  refreshTokens,
  getUser,
  getMember,

  // For tests only
  resetRateLimit() {
    blockedUntil = 0;
  },
};
