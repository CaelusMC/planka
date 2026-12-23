/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const crypto = require('crypto');

const { SCOPES } = require('./discord');
const OneTimeStore = require('./one-time-store');

const STATE_COOKIE_NAME = 'discordAuthState';
const TICKET_COOKIE_NAME = 'discordAuthTicket';

const STATE_TTL_SECONDS = 10 * 60;
const TICKET_TTL_SECONDS = 2 * 60;

const states = new OneTimeStore(STATE_TTL_SECONDS);
const tickets = new OneTimeStore(TICKET_TTL_SECONDS);

const hash = (value) => crypto.createHash('sha256').update(value).digest('base64url');

const getCookieOptions = (sameSite) => ({
  sameSite,
  path: `${sails.config.custom.baseUrlPath}/api/auth/discord`,
  secure: sails.config.custom.baseUrlSecure,
  httpOnly: true,
});

const clearCookie = (res, name) => {
  res.clearCookie(name, { path: `${sails.config.custom.baseUrlPath}/api/auth/discord` });
};

// Remembers the attempt on this side, ties it to the browser through a cookie
// and returns the address to send that browser to. `context` tells the callback
// what the attempt was for.
const start = (res, context) => {
  const browserToken = crypto.randomBytes(32).toString('base64url');
  const codeVerifier = crypto.randomBytes(32).toString('base64url');

  const state = states.put({
    ...context,
    codeVerifier,
    browserTokenHash: hash(browserToken),
  });

  // Discord sends the browser back with a top-level navigation, which `strict`
  // would withhold the cookie from
  res.cookie(STATE_COOKIE_NAME, browserToken, {
    ...getCookieOptions('lax'),
    maxAge: STATE_TTL_SECONDS * 1000,
  });

  const url = new URL(sails.config.custom.discordAuthorizeUrl);
  url.search = new URLSearchParams({
    state,
    response_type: 'code',
    client_id: sails.config.custom.discordClientId,
    redirect_uri: sails.config.custom.discordRedirectUri,
    scope: SCOPES.join(' '),
    code_challenge: hash(codeVerifier),
    code_challenge_method: 'S256',
  }).toString();

  return url.href;
};

const finish = (req, res) => {
  const { state } = req.query;
  const browserToken = req.cookies[STATE_COOKIE_NAME];

  clearCookie(res, STATE_COOKIE_NAME);

  const attempt = typeof state === 'string' ? states.take(state) : null;

  if (!attempt || !browserToken || hash(browserToken) !== attempt.browserTokenHash) {
    return null;
  }

  return attempt;
};

// The callback is a navigation, and the session is issued to a request made by
// the page. The ticket carries the result from one to the other without putting
// anything in an address.
const issueTicket = (res, userId) => {
  res.cookie(TICKET_COOKIE_NAME, tickets.put({ userId }), {
    ...getCookieOptions('strict'),
    maxAge: TICKET_TTL_SECONDS * 1000,
  });
};

const redeemTicket = (req, res) => {
  const ticket = req.cookies && req.cookies[TICKET_COOKIE_NAME];

  clearCookie(res, TICKET_COOKIE_NAME);

  return ticket ? tickets.take(ticket) : null;
};

module.exports = {
  start,
  finish,
  issueTicket,
  redeemTicket,
};
