/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/**
 * @swagger
 * /auth/discord/exchange:
 *   post:
 *     summary: Complete Discord login
 *     description: Exchanges the one-time ticket set by the callback for an access token. Continues with the same steps as a password login.
 *     tags:
 *       - Discord Authentication
 *     operationId: exchangeDiscordTicket
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required:
 *                 - item
 *               properties:
 *                 item:
 *                   type: string
 *                   description: Access token for API authentication
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 *     security: []
 */

const flow = require('../../../utils/discord-flow');
const { getRemoteAddress } = require('../../../utils/remote-address');

const Errors = {
  INVALID_TICKET: {
    invalidTicket: 'Invalid Discord login ticket',
  },
};

module.exports = {
  exits: {
    invalidTicket: {
      responseType: 'unauthorized',
    },
    termsAcceptanceRequired: {
      responseType: 'forbidden',
    },
    totpVerificationRequired: {
      responseType: 'forbidden',
    },
    adminLoginRequiredToInitializeInstance: {
      responseType: 'forbidden',
    },
  },

  async fn() {
    const ticket = this.req.isSocket ? null : flow.redeemTicket(this.req, this.res);

    if (!ticket) {
      throw Errors.INVALID_TICKET;
    }

    const user = await User.qm.getOneById(ticket.userId, {
      withDeactivated: false,
    });

    if (!user || (await sails.helpers.discord.ensureAccess(user)) !== 'allowed') {
      throw Errors.INVALID_TICKET;
    }

    const result = await sails.helpers.accessTokens.handleSteps
      .with({
        user,
        remoteAddress: getRemoteAddress(this.req),
        request: this.req,
        response: this.res,
        withHttpOnlyToken: true,
      })
      .intercept('adminLoginRequiredToInitializeInstance', (error) => ({
        adminLoginRequiredToInitializeInstance: error.raw,
      }))
      .intercept('termsAcceptanceRequired', (error) => ({
        termsAcceptanceRequired: error.raw,
      }))
      .intercept('totpVerificationRequired', (error) => ({
        totpVerificationRequired: error.raw,
      }));

    sails.log.info(`User ${user.id} logged in with Discord`);

    return result;
  },
};
