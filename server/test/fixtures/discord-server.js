/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const crypto = require('crypto');
const http = require('http');

// The three endpoints of Discord the login relies on, with the behaviour the
// tests need to provoke. No request ever leaves the machine.

const createDiscordServer = async () => {
  const identities = new Map();
  const codes = new Map();
  const accessTokens = new Map();
  const refreshTokens = new Map();

  const state = {
    failure: null,
    memberRequestsTotal: 0,
    refreshesTotal: 0,
  };

  const issueTokens = (discordId) => {
    const accessToken = crypto.randomUUID();
    const refreshToken = crypto.randomUUID();
    accessTokens.set(accessToken, discordId);
    refreshTokens.set(refreshToken, discordId);

    return {
      token_type: 'Bearer',
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: 604800,
      scope: 'identify guilds.members.read',
    };
  };

  const handleToken = (params) => {
    if (params.get('grant_type') === 'refresh_token') {
      const discordId = refreshTokens.get(params.get('refresh_token'));
      refreshTokens.delete(params.get('refresh_token'));
      state.refreshesTotal += 1;

      return discordId ? [200, issueTokens(discordId)] : [400, { error: 'invalid_grant' }];
    }

    const code = codes.get(params.get('code'));
    codes.delete(params.get('code'));

    const challenge = crypto
      .createHash('sha256')
      .update(params.get('code_verifier') || '')
      .digest('base64url');

    if (!code || (code.challenge && code.challenge !== challenge)) {
      return [400, { error: 'invalid_grant' }];
    }

    return [200, issueTokens(code.discordId)];
  };

  const handle = (req, body) => {
    if (state.failure) {
      return state.failure;
    }

    if (req.url === '/oauth2/token') {
      return handleToken(new URLSearchParams(body));
    }

    const identity = identities.get(
      accessTokens.get((req.headers.authorization || '').replace('Bearer ', '')),
    );

    if (!identity) {
      return [401, { code: 0, message: '401: Unauthorized' }];
    }

    if (req.url === '/users/@me') {
      return [200, identity.user];
    }

    state.memberRequestsTotal += 1;

    return identity.roles
      ? [200, { roles: identity.roles, user: identity.user }]
      : [404, { code: 10004, message: 'Unknown Guild' }];
  };

  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      const [status, data, headers = {}] = handle(req, body);
      res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
      res.end(JSON.stringify(data));
    });
  });

  await new Promise((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });

  return {
    state,
    url: `http://127.0.0.1:${server.address().port}`,
    setIdentity(user, roles) {
      identities.set(user.id, { user, roles });
    },
    createCode(discordId, challenge) {
      const code = crypto.randomUUID();
      codes.set(code, { discordId, challenge });

      return code;
    },
    revokeAccessTokens() {
      accessTokens.clear();
    },
    revokeRefreshTokens() {
      refreshTokens.clear();
    },
    close: () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(resolve);
      }),
  };
};

module.exports = createDiscordServer;
