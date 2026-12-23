/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const { isPlaceholderEmail } = require('../../../utils/discord');

module.exports = {
  inputs: {
    transporter: {
      type: 'ref',
      required: true,
    },
    to: {
      type: 'string',
      required: true,
    },
    subject: {
      type: 'string',
      required: true,
    },
    html: {
      type: 'string',
      required: true,
    },
  },

  async fn(inputs) {
    // Accounts created by a Discord login have no address until someone sets one
    if (isPlaceholderEmail(inputs.to)) {
      return;
    }

    try {
      const info = await inputs.transporter.sendMail(inputs);

      sails.log.info(`Email sent: ${info.messageId}`);
    } catch (error) {
      sails.log.error(`Error sending email: ${error}`);
    }
  },
};
