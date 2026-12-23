/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const { decryptToken, encryptToken } = require('../../../utils/discord');
const discord = require('../../../utils/discord');
const { ErrorTypes, getMember, refreshTokens } = require('../../../utils/discord-client');

const REFRESH_LEEWAY = 60 * 1000;
const RETRY_AFTER_FAILURE = 10 * 1000;

const Results = {
  ALLOWED: 'allowed',
  DENIED: 'denied',
  // Discord could not be asked and the last answer is too old to rely on
  UNAVAILABLE: 'unavailable',
};

// One verification per account at a time; whoever asks meanwhile shares it
const verificationByUserId = new Map();
const nextAttemptAtByUserId = new Map();

const refresh = async (discordCredential) => {
  let tokens;
  try {
    tokens = await refreshTokens(decryptToken(discordCredential.refreshToken));
  } catch (error) {
    if (error.type === ErrorTypes.INVALID_TOKEN) {
      // Another process may have refreshed in between, which retires the token
      // this one was holding
      const current = await DiscordCredential.qm.getOneByUserId(discordCredential.userId);

      if (current && current.refreshToken !== discordCredential.refreshToken) {
        return current;
      }
    }

    throw error;
  }

  const values = {
    accessToken: encryptToken(tokens.accessToken),
    refreshToken: encryptToken(tokens.refreshToken),
    expiresAt: tokens.expiresAt,
  };

  // Only over the pair it was obtained with: a login in the meantime has stored
  // a newer one
  const updated = await DiscordCredential.qm.updateOne(
    { id: discordCredential.id, refreshToken: discordCredential.refreshToken },
    values,
  );

  return updated || { ...discordCredential, ...values };
};

const fetchMember = async (user) => {
  let discordCredential = await DiscordCredential.qm.getOneByUserId(user.id);

  if (!discordCredential) {
    return null;
  }

  let isFresh = false;
  if (new Date(discordCredential.expiresAt).getTime() - Date.now() < REFRESH_LEEWAY) {
    discordCredential = await refresh(discordCredential);
    isFresh = true;
  }

  try {
    return await getMember(decryptToken(discordCredential.accessToken));
  } catch (error) {
    if (error.type !== ErrorTypes.INVALID_TOKEN || isFresh) {
      throw error;
    }
  }

  discordCredential = await refresh(discordCredential);
  return getMember(decryptToken(discordCredential.accessToken));
};

const verify = async (user) => {
  const startedAt = new Date();

  let member;
  let status;

  try {
    member = await fetchMember(user);

    if (!member) {
      status = User.DiscordAccessStatuses.UNVERIFIED;
    } else if (!discord.isMemberAuthorized(member)) {
      status = User.DiscordAccessStatuses.DISABLED;
    }
  } catch (error) {
    switch (error.type) {
      case ErrorTypes.NOT_MEMBER:
        status = User.DiscordAccessStatuses.DISABLED;

        break;
      case ErrorTypes.UNAVAILABLE:
        nextAttemptAtByUserId.set(user.id, Date.now() + RETRY_AFTER_FAILURE);
        sails.log.warn(`Discord access of user ${user.id} could not be verified: ${error.message}`);

        return Results.UNAVAILABLE;
      default:
        // The grant was withdrawn, or the stored tokens cannot be read any more
        status = User.DiscordAccessStatuses.UNVERIFIED;
    }
  }

  nextAttemptAtByUserId.delete(user.id);

  if (status) {
    // A login that finished while this was running knows better
    const current = await User.qm.getOneById(user.id);

    if (current && new Date(current.discordLastVerifiedAt) > startedAt) {
      return Results.ALLOWED;
    }

    await sails.helpers.discord.revokeAccess.with({ user, status });
    return Results.DENIED;
  }

  const { user: updatedUser } = await User.qm.updateOne(
    {
      id: user.id,
      discordId: user.discordId,
      discordAccessStatus: User.DiscordAccessStatuses.AUTHORIZED,
    },
    {
      discordLastVerifiedAt: startedAt.toISOString(),
    },
  );

  return updatedUser ? Results.ALLOWED : Results.DENIED;
};

const verifyOnce = (user) => {
  let verification = verificationByUserId.get(user.id);

  if (!verification) {
    if (Date.now() < nextAttemptAtByUserId.get(user.id)) {
      return Promise.resolve(Results.UNAVAILABLE);
    }

    verification = verify(user).finally(() => {
      verificationByUserId.delete(user.id);
    });

    verificationByUserId.set(user.id, verification);
  }

  return verification;
};

module.exports = {
  inputs: {
    user: {
      type: 'ref',
      required: true,
    },
  },

  async fn(inputs) {
    const { user } = inputs;

    if (!user.discordId || discord.isEmergencyUser(user)) {
      return Results.ALLOWED;
    }

    // With the integration off an account that has a password behaves as it did
    // before; one that only ever had Discord has nothing left to vouch for it
    if (!discord.isEnabled()) {
      return user.password ? Results.ALLOWED : Results.DENIED;
    }

    if (user.discordAccessStatus !== User.DiscordAccessStatuses.AUTHORIZED) {
      return Results.DENIED;
    }

    const maxAge = sails.config.custom.discordMembershipRecheckSeconds * 1000;
    const age = user.discordLastVerifiedAt
      ? Math.abs(Date.now() - new Date(user.discordLastVerifiedAt).getTime())
      : Infinity;

    if (age < maxAge / 2) {
      return Results.ALLOWED;
    }

    // From half way on it is renewed ahead of time, so that requests do not
    // wait for Discord and a short outage goes unnoticed
    if (age < maxAge) {
      verifyOnce(user).catch((error) => {
        sails.log.error(error);
      });

      return Results.ALLOWED;
    }

    return verifyOnce(user);
  },
};
