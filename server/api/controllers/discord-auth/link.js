/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/**
 * @swagger
 * /auth/discord/link:
 *   post:
 *     summary: Link a Discord account
 *     description: Returns the address at which the current user confirms the Discord account to link. Requires a session; API keys are not accepted.
 *     tags:
 *       - Discord Authentication
 *     operationId: linkDiscordAccount
 *     responses:
 *       200:
 *         description: Address to send the browser to
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required:
 *                 - item
 *               properties:
 *                 item:
 *                   type: string
 *                   description: Discord authorization address
 *                   example: https://discord.com/oauth2/authorize?response_type=code
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 *       409:
 *         $ref: '#/components/responses/Conflict'
 */

const { isEnabled } = require('../../../utils/discord');
const flow = require('../../../utils/discord-flow');

module.exports = {
  exits: {
    notConfigured: {
      responseType: 'notFound',
    },
    alreadyLinked: {
      responseType: 'conflict',
    },
  },

  async fn() {
    const { currentSession, currentUser } = this.req;

    // The cookie that ties the attempt to the browser cannot travel over a socket
    if (!isEnabled() || this.req.isSocket) {
      throw { notConfigured: 'Discord login is not configured' };
    }

    if (currentUser.discordId) {
      throw { alreadyLinked: 'Discord account already linked' };
    }

    return {
      item: flow.start(this.res, {
        linkUserId: currentUser.id,
        linkSessionId: currentSession.id,
      }),
    };
  },
};
