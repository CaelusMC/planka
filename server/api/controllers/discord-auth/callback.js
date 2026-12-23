/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/**
 * @swagger
 * /auth/discord/callback:
 *   get:
 *     summary: Finish Discord authorization
 *     description: Address Discord returns the browser to. Always answers with a redirect into the application.
 *     tags:
 *       - Discord Authentication
 *     operationId: finishDiscordAuthorization
 *     parameters:
 *       - name: code
 *         in: query
 *         schema:
 *           type: string
 *       - name: state
 *         in: query
 *         schema:
 *           type: string
 *     responses:
 *       302:
 *         description: Redirect into the application
 *     security: []
 */

const { isEnabled, isMemberAuthorized } = require('../../../utils/discord');
const { ErrorTypes, exchangeCode, getMember, getUser } = require('../../../utils/discord-client');
const flow = require('../../../utils/discord-flow');
const { getRemoteAddress } = require('../../../utils/remote-address');

const MAX_CODE_LENGTH = 512;

// The codes the client has a message for
const ERROR_CODES = [
  'accountDeactivated',
  'activeLimitReached',
  'discordAccountAlreadyInUse',
  'userAlreadyLinked',
];

const authorize = async (code, codeVerifier) => {
  const tokens = await exchangeCode(code, codeVerifier);
  const discordUser = await getUser(tokens.accessToken);

  let isAuthorized;
  try {
    isAuthorized = isMemberAuthorized(await getMember(tokens.accessToken));
  } catch (error) {
    if (error.type !== ErrorTypes.NOT_MEMBER) {
      throw error;
    }

    isAuthorized = false;
  }

  return { tokens, discordUser, isAuthorized };
};

const getLinkingUser = async ({ linkUserId, linkSessionId }) => {
  const session = await Session.findOne({
    id: linkSessionId,
    userId: linkUserId,
    deletedAt: null,
  });

  return session ? User.qm.getOneById(linkUserId, { withDeactivated: false }) : null;
};

module.exports = {
  exits: {
    success: {
      responseType: 'redirect',
    },
  },

  // Every address returned from here is a fixed path of this application. The
  // page remembers by itself where the visit was heading, so nothing in the
  // request can influence the destination.
  async fn() {
    const { query } = this.req;
    const { baseUrlPath } = sails.config.custom;

    this.res.set({
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
    });

    const attempt = flow.finish(this.req, this.res);
    const isLinking = !!attempt && !!attempt.linkUserId;

    const redirectWithError = (errorCode) =>
      `${baseUrlPath}${isLinking ? '/' : '/login'}?discordError=${errorCode}`;

    if (!isEnabled()) {
      return redirectWithError('notConfigured');
    }

    if (!attempt) {
      sails.log.warn(`Invalid Discord login state! (IP: ${getRemoteAddress(this.req)})`);
      return redirectWithError('invalidState');
    }

    if (query.error === 'access_denied') {
      return redirectWithError('cancelled');
    }

    if (typeof query.code !== 'string' || !query.code || query.code.length > MAX_CODE_LENGTH) {
      return redirectWithError('failed');
    }

    try {
      const { tokens, discordUser, isAuthorized } = await authorize(
        query.code,
        attempt.codeVerifier,
      );

      if (!isAuthorized) {
        const user = await User.qm.getOneByDiscordId(discordUser.id);

        if (user && user.discordAccessStatus !== User.DiscordAccessStatuses.DISABLED) {
          await sails.helpers.discord.revokeAccess.with({
            user,
            status: User.DiscordAccessStatuses.DISABLED,
          });
        }

        sails.log.warn('Discord login refused: not a member or no allowed role');
        return redirectWithError('notAuthorized');
      }

      if (isLinking) {
        const user = await getLinkingUser(attempt);

        if (!user) {
          return redirectWithError('invalidState');
        }

        await sails.helpers.discord.linkUser.with({ user, discordUser, tokens });
        return `${baseUrlPath}/?discordLinked=true`;
      }

      const user = await sails.helpers.discord.provisionUser.with({ discordUser, tokens });

      flow.issueTicket(this.res, user.id);
      return `${baseUrlPath}/login?discord=complete`;
    } catch (error) {
      if (ERROR_CODES.includes(error.code)) {
        return redirectWithError(error.code);
      }

      if (error.type === ErrorTypes.UNAVAILABLE) {
        sails.log.warn(`Discord login failed: ${error.message}`);
        return redirectWithError('unavailable');
      }

      if (error.type) {
        sails.log.warn(`Discord login failed: ${error.message}`);
      } else {
        sails.log.error(error);
      }

      return redirectWithError('failed');
    }
  },
};
