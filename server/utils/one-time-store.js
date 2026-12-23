/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const crypto = require('crypto');

// Values that can be taken out exactly once and only for a while, held in the
// process that serves the request, like the counters in `check-rate-limit`.
// A restart forgets them, which costs whoever was signing in a second click.

const MAX_SIZE = 10000;

class OneTimeStore {
  constructor(ttlSeconds) {
    this.ttl = ttlSeconds * 1000;
    this.entries = new Map();
  }

  put(value) {
    const now = Date.now();

    // Insertion order is expiry order, since every entry lives equally long
    // eslint-disable-next-line no-restricted-syntax
    for (const [key, entry] of this.entries) {
      if (entry.expiresAt > now && this.entries.size < MAX_SIZE) {
        break;
      }

      this.entries.delete(key);
    }

    const key = crypto.randomBytes(32).toString('base64url');
    this.entries.set(key, { value, expiresAt: now + this.ttl });

    return key;
  }

  take(key) {
    const entry = this.entries.get(key);

    if (!entry) {
      return null;
    }

    this.entries.delete(key);

    return entry.expiresAt > Date.now() ? entry.value : null;
  }
}

module.exports = OneTimeStore;
