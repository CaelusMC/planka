/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/**
 * @swagger
 * /auth/discord:
 *   get:
 *     summary: Start Discord login
 *     description: Redirects the browser to Discord. Available only when Discord login is configured.
 *     tags:
 *       - Discord Authentication
 *     operationId: startDiscordLogin
 *     responses:
 *       302:
 *         description: Redirect to the Discord authorization page
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *     security: []
 */

const { isEnabled } = require('../../../utils/discord');
const flow = require('../../../utils/discord-flow');
const { getRemoteAddress } = require('../../../utils/remote-address');

module.exports = {
  exits: {
    success: {
      responseType: 'redirect',
    },
    notConfigured: {
      responseType: 'notFound',
    },
  },

  async fn() {
    if (!isEnabled()) {
      throw { notConfigured: 'Discord login is not configured' };
    }

    this.res.set('Cache-Control', 'no-store');

    const { isExceeded } = sails.helpers.utils.checkRateLimit.with({
      key: `discord-auth:ip:${getRemoteAddress(this.req)}`,
      windowSeconds: sails.config.custom.authRateLimitWindow,
      max: sails.config.custom.authRateLimitMaxPerIp,
    });

    if (isExceeded) {
      return `${sails.config.custom.baseUrlPath}/login?discordError=rateLimitExceeded`;
    }

    return flow.start(this.res, {});
  },
};
