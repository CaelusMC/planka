/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/**
 * serviceUnavailable.js
 *
 * A custom response.
 *
 * Example usage:
 * ```
 *     return res.serviceUnavailable();
 *     // -or-
 *     return res.serviceUnavailable(optionalData);
 * ```
 *
 * Or with actions2:
 * ```
 *     exits: {
 *       somethingHappened: {
 *         responseType: 'serviceUnavailable'
 *       }
 *     }
 * ```
 */

module.exports = function serviceUnavailable(message) {
  const { res } = this;

  res.set('Retry-After', '10');

  return res.status(503).json({
    code: 'E_SERVICE_UNAVAILABLE',
    message,
  });
};
