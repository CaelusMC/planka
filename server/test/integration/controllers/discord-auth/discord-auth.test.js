/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const { expect } = require('chai');
const request = require('supertest');
const bcrypt = require('bcrypt');

const createDiscordServer = require('../../../fixtures/discord-server');
const { resetRateLimit } = require('../../../../utils/discord-client');

const GUILD_ID = '900000000000000001';
const ALLOWED_ROLE_ID = '900000000000000002';
const OTHER_ROLE_ID = '900000000000000003';

const DISCORD_CONFIG = {
  discordAuthEnabled: true,
  discordAuthEnforced: false,
  discordClientId: '900000000000000004',
  discordClientSecret: 'test-client-secret',
  discordRedirectUri: 'http://localhost:1337/api/auth/discord/callback',
  discordGuildId: GUILD_ID,
  discordAllowedRoleIds: [ALLOWED_ROLE_ID],
  discordMembershipRecheckSeconds: 300,
  discordTokenEncryptionKey: 'test-encryption-key',
  authRateLimitMaxPerIp: 100000,
};

describe('Discord authentication', () => {
  let discord;
  let signature;
  let wasInitialized;
  let previousConfig;
  let counter = 0;

  const createdUserIds = new Set();
  const suffix = Date.now().toString().slice(-9);

  const app = () => sails.hooks.http.app;

  const createDiscordUser = (values = {}) => {
    counter += 1;

    return {
      id: `7${suffix}${String(counter).padStart(8, '0')}`,
      username: `staff${suffix}${counter}`,
      global_name: `Staff ${counter}`,
      avatar: null,
      ...values,
    };
  };

  const createLegacyUser = async (values = {}) => {
    counter += 1;

    const user = await User.qm.createOne({
      email: `legacy-${suffix}-${counter}@test.test`,
      password: await bcrypt.hash('password', 4),
      role: User.Roles.BOARD_USER,
      name: `Legacy ${counter}`,
      username: `legacy${suffix}${counter}`,
      termsSignature: signature,
      ...values,
    });

    createdUserIds.add(user.id);
    return user;
  };

  const getCookies = (response) =>
    Object.fromEntries(
      (response.headers['set-cookie'] || []).map((cookie) => {
        const [pair] = cookie.split(';');
        const index = pair.indexOf('=');
        return [pair.slice(0, index), pair.slice(index + 1)];
      }),
    );

  const start = async () => {
    const response = await request(app()).get('/api/auth/discord');
    expect(response.status).to.equal(302);

    return { url: new URL(response.headers.location), cookies: getCookies(response) };
  };

  const finish = ({ url, cookies }, code, state = url.searchParams.get('state')) =>
    request(app())
      .get('/api/auth/discord/callback')
      .query({ code, state })
      .set('Cookie', `discordAuthState=${cookies.discordAuthState}`);

  const authorize = async (discordUser) => {
    const attempt = await start();
    const code = discord.createCode(discordUser.id, attempt.url.searchParams.get('code_challenge'));

    return finish(attempt, code);
  };

  const exchange = (response) =>
    request(app())
      .post('/api/auth/discord/exchange')
      .set('Cookie', `discordAuthTicket=${getCookies(response).discordAuthTicket}`);

  const trackUser = async (discordUser) => {
    const user = await User.qm.getOneByDiscordId(discordUser.id);

    if (user) {
      createdUserIds.add(user.id);
    }

    return user;
  };

  // Up to a session that works, terms included
  const login = async (discordUser) => {
    const response = await authorize(discordUser);
    expect(response.headers.location).to.equal('/login?discord=complete');
    await trackUser(discordUser);

    let result = await exchange(response);
    const { httpOnlyToken } = getCookies(result);

    if (result.status === 403) {
      result = await request(app())
        .post('/api/access-tokens/accept-terms')
        .set('Cookie', `httpOnlyToken=${httpOnlyToken}`)
        .send({ signature, pendingToken: result.body.pendingToken });
    }

    expect(result.status).to.equal(200);

    return {
      Authorization: `Bearer ${result.body.item}`,
      Cookie: `httpOnlyToken=${httpOnlyToken}`,
    };
  };

  const getMe = (headers) => request(app()).get('/api/users/me').set(headers);

  const expireVerification = (user, seconds = 3600) =>
    User.updateOne(user.id).set({
      discordLastVerifiedAt: new Date(Date.now() - seconds * 1000).toISOString(),
    });

  const signInWithPassword = (user) =>
    request(app())
      .post('/api/access-tokens')
      .send({ emailOrUsername: user.email, password: 'password' });

  before(async () => {
    discord = await createDiscordServer();
    previousConfig = { ...sails.config.custom };

    ({ signature } = await sails.hooks.terms.getPayload());

    const internalConfig = await InternalConfig.qm.getOneMain();
    wasInitialized = internalConfig.isInitialized;
    await InternalConfig.updateOne(InternalConfig.MAIN_ID).set({ isInitialized: true });
  });

  beforeEach(() => {
    resetRateLimit();
    discord.state.failure = null;
    Object.assign(sails.config.custom, previousConfig, DISCORD_CONFIG, {
      discordApiBaseUrl: discord.url,
    });
  });

  after(async () => {
    Object.assign(sails.config.custom, previousConfig);
    await discord.close();

    const ids = [...createdUserIds];
    await Session.destroy({ userId: ids });
    await DiscordCredential.destroy({ userId: ids });
    await User.destroy({ id: ids });
    await InternalConfig.updateOne(InternalConfig.MAIN_ID).set({ isInitialized: wasInitialized });
  });

  describe('login', () => {
    it('asks Discord only for the minimal scopes, with state and PKCE', async () => {
      const { url } = await start();

      expect(url.origin + url.pathname).to.equal('https://discord.com/oauth2/authorize');
      expect(url.searchParams.get('scope')).to.equal('identify guilds.members.read');
      expect(url.searchParams.get('code_challenge_method')).to.equal('S256');
      expect(url.searchParams.get('state')).to.have.length.above(30);
      expect(url.searchParams.get('redirect_uri')).to.equal(DISCORD_CONFIG.discordRedirectUri);
    });

    it('creates the account of a new authorized member with minimal rights', async () => {
      const discordUser = createDiscordUser();
      discord.setIdentity(discordUser, [OTHER_ROLE_ID, ALLOWED_ROLE_ID]);

      const headers = await login(discordUser);
      const response = await getMe(headers);

      expect(response.status).to.equal(200);
      expect(response.body.item).to.include({
        role: User.Roles.BOARD_USER,
        name: discordUser.global_name,
        username: discordUser.username,
        discordId: discordUser.id,
      });

      const user = await User.qm.getOneByDiscordId(discordUser.id);
      expect(user.password).to.equal(null);
      expect(user.email).to.equal(`${discordUser.id}@discord.invalid`);
      expect(await BoardMembership.qm.getByUserId(user.id)).to.have.lengthOf(0);

      const credential = await DiscordCredential.qm.getOneByUserId(user.id);
      expect(credential.accessToken).to.not.match(/^[0-9a-f-]{36}$/);
      expect(JSON.stringify(response.body)).to.not.include(credential.accessToken);
    });

    it('recognises a returning member and refreshes the Discord profile', async () => {
      const discordUser = createDiscordUser();
      discord.setIdentity(discordUser, [ALLOWED_ROLE_ID]);
      await login(discordUser);
      const user = await User.qm.getOneByDiscordId(discordUser.id);

      const avatar = 'a'.repeat(32);
      discord.setIdentity({ ...discordUser, global_name: 'Renamed', avatar }, [ALLOWED_ROLE_ID]);
      const response = await getMe(await login(discordUser));

      expect(response.body.item.id).to.equal(user.id);
      expect(response.body.item.name).to.equal('Renamed');
      expect(response.body.item.discordAvatarUrl).to.include(avatar);

      // A name chosen here is not taken back
      await User.updateOne(user.id).set({ name: 'Chosen here' });
      discord.setIdentity({ ...discordUser, global_name: 'Third' }, [ALLOWED_ROLE_ID]);
      const { body } = await getMe(await login(discordUser));
      expect(body.item.name).to.equal('Chosen here');
    });

    it('refuses members without an allowed role and outsiders, creating nothing', async () => {
      const cases = [[OTHER_ROLE_ID], [], null];

      // eslint-disable-next-line no-restricted-syntax
      for (const roles of cases) {
        const discordUser = createDiscordUser();
        discord.setIdentity(discordUser, roles);

        // eslint-disable-next-line no-await-in-loop
        const response = await authorize(discordUser);

        expect(response.headers.location).to.equal('/login?discordError=notAuthorized');
        expect(getCookies(response).discordAuthTicket).to.equal(undefined);
        // eslint-disable-next-line no-await-in-loop
        expect(await User.qm.getOneByDiscordId(discordUser.id)).to.equal(undefined);
      }
    });

    it('creates one account when the same person signs in several times at once', async () => {
      const discordUser = createDiscordUser();
      discord.setIdentity(discordUser, [ALLOWED_ROLE_ID]);

      const responses = await Promise.all([1, 2, 3, 4].map(() => authorize(discordUser)));
      responses.forEach((response) => {
        expect(response.headers.location).to.equal('/login?discord=complete');
      });

      const users = await User.find({ discordId: discordUser.id });
      users.forEach(({ id }) => createdUserIds.add(id));
      expect(users).to.have.lengthOf(1);
      expect(await DiscordCredential.find({ userId: users[0].id })).to.have.lengthOf(1);
    });

    it('never takes over an account with the same username', async () => {
      const legacyUser = await createLegacyUser();
      const discordUser = createDiscordUser({ username: legacyUser.username });
      discord.setIdentity(discordUser, [ALLOWED_ROLE_ID]);

      const { body } = await getMe(await login(discordUser));

      expect(body.item.id).to.not.equal(legacyUser.id);
      expect(body.item.username).to.not.equal(legacyUser.username);
      expect((await User.qm.getOneById(legacyUser.id)).discordId).to.equal(null);
    });

    it('rejects a wrong, reused or foreign state and a bad code', async () => {
      const discordUser = createDiscordUser();
      discord.setIdentity(discordUser, [ALLOWED_ROLE_ID]);
      const invalidState = '/login?discordError=invalidState';

      const wrong = await start();
      expect((await finish(wrong, 'code', 'wrong')).headers.location).to.equal(invalidState);

      const foreign = await start();
      const other = await start();
      const mixed = { url: foreign.url, cookies: other.cookies };
      expect((await finish(mixed, 'code')).headers.location).to.equal(invalidState);
      // Looking at it with the wrong browser has used it up
      expect((await finish(foreign, 'code')).headers.location).to.equal(invalidState);

      const attempt = await start();
      expect((await finish(attempt, 'made-up')).headers.location).to.equal(
        '/login?discordError=failed',
      );
      expect((await finish(attempt, 'made-up')).headers.location).to.equal(invalidState);
    });

    it('ignores anything in the request that looks like a destination', async () => {
      const discordUser = createDiscordUser();
      discord.setIdentity(discordUser, [ALLOWED_ROLE_ID]);

      const response = await request(app())
        .get('/api/auth/discord')
        .query({ redirect: 'https://evil.test', next: '//evil.test' });

      expect(response.headers.location).to.not.include('evil.test');
    });

    it('redeems a ticket once', async () => {
      const discordUser = createDiscordUser();
      discord.setIdentity(discordUser, [ALLOWED_ROLE_ID]);
      const response = await authorize(discordUser);
      await trackUser(discordUser);

      expect((await exchange(response)).status).to.equal(403); // Terms come first
      expect((await exchange(response)).status).to.equal(401);
    });

    it('reports an outage without creating anything', async () => {
      const discordUser = createDiscordUser();
      discord.setIdentity(discordUser, [ALLOWED_ROLE_ID]);
      discord.state.failure = [503, {}];

      const response = await authorize(discordUser);

      expect(response.headers.location).to.equal('/login?discordError=unavailable');
      expect(await User.qm.getOneByDiscordId(discordUser.id)).to.equal(undefined);
    });

    it('respects Retry-After', async () => {
      const discordUser = createDiscordUser();
      discord.setIdentity(discordUser, [ALLOWED_ROLE_ID]);

      discord.state.failure = [429, { retry_after: 30 }, { 'Retry-After': '30' }];
      await authorize(discordUser);

      // Discord is fine again, but it asked for half a minute of silence
      discord.state.failure = null;
      const response = await authorize(discordUser);
      expect(response.headers.location).to.equal('/login?discordError=unavailable');
    });

    it('does not let a deactivated account in', async () => {
      const discordUser = createDiscordUser();
      discord.setIdentity(discordUser, [ALLOWED_ROLE_ID]);
      await login(discordUser);
      const user = await User.qm.getOneByDiscordId(discordUser.id);
      await User.updateOne(user.id).set({ isDeactivated: true });

      const response = await authorize(discordUser);
      expect(response.headers.location).to.equal('/login?discordError=accountDeactivated');
    });

    it('answers a password attempt on a passwordless account like any wrong one', async () => {
      const discordUser = createDiscordUser();
      discord.setIdentity(discordUser, [ALLOWED_ROLE_ID]);
      await login(discordUser);

      const response = await request(app())
        .post('/api/access-tokens')
        .send({ emailOrUsername: discordUser.username, password: 'password' });

      expect(response.status).to.equal(401);
    });
  });

  describe('live access', () => {
    let discordUser;
    let headers;
    let user;

    beforeEach(async () => {
      discordUser = createDiscordUser();
      discord.setIdentity(discordUser, [ALLOWED_ROLE_ID]);
      headers = await login(discordUser);
      user = await User.qm.getOneByDiscordId(discordUser.id);
    });

    it('does not ask Discord again while the last answer is fresh', async () => {
      const { memberRequestsTotal } = discord.state;
      await getMe(headers);
      await getMe(headers);

      expect(discord.state.memberRequestsTotal).to.equal(memberRequestsTotal);
    });

    it('shares one verification between concurrent requests', async () => {
      await expireVerification(user);
      const { memberRequestsTotal } = discord.state;

      const responses = await Promise.all([1, 2, 3, 4, 5].map(() => getMe(headers)));

      responses.forEach(({ status }) => expect(status).to.equal(200));
      expect(discord.state.memberRequestsTotal).to.equal(memberRequestsTotal + 1);
    });

    it('ends sessions and API keys when the role is gone, and keeps the account', async () => {
      const apiKey = `key-${discordUser.id}`;
      await User.updateOne(user.id).set({ apiKeyHash: sails.helpers.utils.hash(apiKey) });
      expect((await getMe({ 'X-Api-Key': apiKey })).status).to.equal(200);

      discord.setIdentity(discordUser, [OTHER_ROLE_ID]);
      await expireVerification(user);

      expect((await getMe(headers)).status).to.equal(401);
      expect((await getMe({ 'X-Api-Key': apiKey })).status).to.equal(401);

      const revokedUser = await User.qm.getOneById(user.id);
      expect(revokedUser.discordAccessStatus).to.equal(User.DiscordAccessStatuses.DISABLED);
      expect(revokedUser.isDeactivated).to.equal(false);
      expect(await DiscordCredential.qm.getOneByUserId(user.id)).to.equal(undefined);

      // The role alone brings nothing back, a new login does, for the same account
      discord.setIdentity(discordUser, [ALLOWED_ROLE_ID]);
      expect((await getMe(headers)).status).to.equal(401);

      const { body } = await getMe(await login(discordUser));
      expect(body.item.id).to.equal(user.id);
      expect((await getMe({ 'X-Api-Key': apiKey })).status).to.equal(200);
    });

    it('ends the access of somebody who left the guild', async () => {
      discord.setIdentity(discordUser, null);
      await expireVerification(user);

      expect((await getMe(headers)).status).to.equal(401);
    });

    it('fails closed during an outage and recovers with the same session', async () => {
      discord.state.failure = [500, {}];

      // Still covered by the last answer
      await expireVerification(user, 200);
      expect((await getMe(headers)).status).to.equal(200);

      await expireVerification(user, 301);
      expect((await getMe(headers)).status).to.equal(503);

      const currentUser = await User.qm.getOneById(user.id);
      expect(currentUser.discordAccessStatus).to.equal(User.DiscordAccessStatuses.AUTHORIZED);

      discord.state.failure = null;
      const { now } = Date;
      Date.now = () => now() + 11 * 1000; // Past the pause between attempts
      try {
        expect((await getMe(headers)).status).to.equal(200);
      } finally {
        Date.now = now;
      }
    });

    it('refreshes an expired token once, however many requests need it', async () => {
      await DiscordCredential.updateOne({ userId: user.id }).set({
        expiresAt: new Date(0).toISOString(),
      });
      await expireVerification(user);
      const { refreshesTotal } = discord.state;

      const responses = await Promise.all([1, 2, 3].map(() => getMe(headers)));

      responses.forEach(({ status }) => expect(status).to.equal(200));
      expect(discord.state.refreshesTotal).to.equal(refreshesTotal + 1);
    });

    it('requires a new login when Discord no longer accepts the tokens', async () => {
      discord.revokeAccessTokens();
      discord.revokeRefreshTokens();
      await expireVerification(user);

      expect((await getMe(headers)).status).to.equal(401);
      expect((await User.qm.getOneById(user.id)).discordAccessStatus).to.equal(
        User.DiscordAccessStatuses.UNVERIFIED,
      );
    });
  });

  describe('linking', () => {
    const link = async (user, discordUser) => {
      const loginResponse = await signInWithPassword(user);
      const headers = { Authorization: `Bearer ${loginResponse.body.item}` };

      const linkResponse = await request(app()).post('/api/auth/discord/link').set(headers);
      expect(linkResponse.status).to.equal(200);

      const attempt = {
        url: new URL(linkResponse.body.item),
        cookies: getCookies(linkResponse),
      };

      const code = discord.createCode(
        discordUser.id,
        attempt.url.searchParams.get('code_challenge'),
      );

      return { headers, response: await finish(attempt, code) };
    };

    it('links from a live session and then recognises the account', async () => {
      const user = await createLegacyUser();
      const discordUser = createDiscordUser();
      discord.setIdentity(discordUser, [ALLOWED_ROLE_ID]);

      const { headers, response } = await link(user, discordUser);
      expect(response.headers.location).to.equal('/?discordLinked=true');

      const again = await request(app()).post('/api/auth/discord/link').set(headers);
      expect(again.status).to.equal(409);

      const { body } = await getMe(await login(discordUser));
      expect(body.item.id).to.equal(user.id);
      expect(body.item.name).to.equal(user.name);
      expect((await signInWithPassword(user)).status).to.equal(200);
    });

    it('blocks a Discord account that belongs to somebody else', async () => {
      const discordUser = createDiscordUser();
      discord.setIdentity(discordUser, [ALLOWED_ROLE_ID]);
      await login(discordUser);

      const user = await createLegacyUser();
      const { response } = await link(user, discordUser);

      expect(response.headers.location).to.equal('/?discordError=discordAccountAlreadyInUse');
      expect((await User.qm.getOneById(user.id)).discordId).to.equal(null);
    });

    it('requires a session', async () => {
      const response = await request(app()).post('/api/auth/discord/link');
      expect(response.status).to.equal(401);
    });

    it('applies the revocation to the password of a linked account as well', async () => {
      const user = await createLegacyUser();
      const discordUser = createDiscordUser();
      discord.setIdentity(discordUser, [ALLOWED_ROLE_ID]);
      const { headers } = await link(user, discordUser);

      discord.setIdentity(discordUser, null);
      await expireVerification(user);

      expect((await getMe(headers)).status).to.equal(401);
      expect((await signInWithPassword(user)).status).to.equal(403);
    });
  });

  describe('configuration', () => {
    it('changes nothing while it is off', async () => {
      sails.config.custom.discordAuthEnabled = false;
      const user = await createLegacyUser();

      expect((await request(app()).get('/api/auth/discord')).status).to.equal(404);
      expect((await signInWithPassword(user)).status).to.equal(200);

      const { body } = await request(app()).get('/api/bootstrap');
      expect(body.item).to.not.have.property('isDiscordAuthEnabled');
    });

    it('stays off when a value is missing or invalid', async () => {
      const cases = [
        { discordAllowedRoleIds: [] },
        { discordAllowedRoleIds: ['staff'] },
        { discordGuildId: undefined },
        { discordClientSecret: '' },
        { discordRedirectUri: 'http://board.example.com/callback' },
      ];

      // eslint-disable-next-line no-restricted-syntax
      for (const values of cases) {
        Object.assign(sails.config.custom, DISCORD_CONFIG, values);
        // eslint-disable-next-line no-await-in-loop
        expect((await request(app()).get('/api/auth/discord')).status).to.equal(404);
      }
    });

    it('leaves only the default admin a password when enforced', async () => {
      const admin = await createLegacyUser({ role: User.Roles.ADMIN });
      const user = await createLegacyUser();
      const { body } = await signInWithPassword(user);
      const headers = { Authorization: `Bearer ${body.item}` };
      expect((await getMe(headers)).status).to.equal(200);

      Object.assign(sails.config.custom, {
        discordAuthEnforced: true,
        defaultAdminEmail: admin.email,
      });

      expect((await signInWithPassword(user)).status).to.equal(403);
      expect((await getMe(headers)).status).to.equal(401);

      discord.state.failure = [503, {}];
      expect((await signInWithPassword(admin)).status).to.equal(200);
    });

    it('does not enforce without a default admin', async () => {
      Object.assign(sails.config.custom, {
        discordAuthEnforced: true,
        defaultAdminEmail: undefined,
      });
      const user = await createLegacyUser();

      expect((await signInWithPassword(user)).status).to.equal(200);
    });
  });
});
