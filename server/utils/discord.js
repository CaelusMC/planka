/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const crypto = require('crypto');

const SNOWFLAKE_REGEX = /^[1-9][0-9]{16,19}$/;
const AVATAR_HASH_REGEX = /^(a_)?[0-9a-f]{32}$/;

// Reserved by RFC 2606: no such domain can ever exist, so the address belongs to
// nobody and can receive nothing
const PLACEHOLDER_EMAIL_DOMAIN = 'discord.invalid';

const MIN_RECHECK_SECONDS = 30;
const MAX_RECHECK_SECONDS = 300;

const SCOPES = ['identify', 'guilds.members.read'];

const isSnowflake = (value) => typeof value === 'string' && SNOWFLAKE_REGEX.test(value);

const isRedirectUriUsable = (value) => {
  let url;
  try {
    url = new URL(value);
  } catch (error) {
    return false;
  }

  if (url.protocol === 'https:') {
    return true;
  }

  return url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
};

const getRecheckSeconds = (value) => {
  const seconds = parseInt(value, 10);

  if (Number.isNaN(seconds)) {
    return MAX_RECHECK_SECONDS;
  }

  return Math.min(Math.max(seconds, MIN_RECHECK_SECONDS), MAX_RECHECK_SECONDS);
};

/* Everything below reads `sails.config.custom` at the time of the call */

// Names of the variables that keep the integration off. An incomplete
// configuration must never read as "everybody is allowed".
const getInvalidVariables = () => {
  const { custom } = sails.config;
  const names = [];

  if (!isSnowflake(custom.discordClientId)) {
    names.push('DISCORD_CLIENT_ID');
  }
  if (!custom.discordClientSecret) {
    names.push('DISCORD_CLIENT_SECRET');
  }
  if (!isRedirectUriUsable(custom.discordRedirectUri)) {
    names.push('DISCORD_REDIRECT_URI');
  }
  if (!isSnowflake(custom.discordGuildId)) {
    names.push('DISCORD_GUILD_ID');
  }
  if (
    custom.discordAllowedRoleIds.length === 0 ||
    !custom.discordAllowedRoleIds.every(isSnowflake)
  ) {
    names.push('DISCORD_ALLOWED_ROLE_IDS');
  }

  return names;
};

const isEnabled = () =>
  sails.config.custom.discordAuthEnabled && getInvalidVariables().length === 0;

// Without a default admin there would be no way back in while Discord is down,
// so the enforcement waits until one is configured
const isEnforced = () =>
  isEnabled() && sails.config.custom.discordAuthEnforced && !!sails.config.custom.defaultAdminEmail;

// The one account that keeps its password whatever happens on Discord
const isEmergencyUser = (user) =>
  !!sails.config.custom.defaultAdminEmail && user.email === sails.config.custom.defaultAdminEmail;

const isMemberAuthorized = (member) =>
  Array.isArray(member.roles) &&
  member.roles.some((roleId) => sails.config.custom.discordAllowedRoleIds.includes(roleId));

const getEncryptionKey = () =>
  Buffer.from(
    crypto.hkdfSync(
      'sha256',
      sails.config.custom.discordTokenEncryptionKey || sails.config.session.secret,
      '',
      'planka:discord-credential',
      32,
    ),
  );

const encryptToken = (value) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const data = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);

  return [iv, cipher.getAuthTag(), data].map((part) => part.toString('base64url')).join('.');
};

// Throws when the value was written with another key or has been tampered with
const decryptToken = (value) => {
  const [iv, authTag, data] = value.split('.').map((part) => Buffer.from(part, 'base64url'));

  const decipher = crypto.createDecipheriv('aes-256-gcm', getEncryptionKey(), iv, {
    authTagLength: 16,
  });
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
};

/* Mapping */

const buildPlaceholderEmail = (discordId) => `${discordId}@${PLACEHOLDER_EMAIL_DOMAIN}`;

const isPlaceholderEmail = (email) => email.endsWith(`@${PLACEHOLDER_EMAIL_DOMAIN}`);

// In order of preference. The last one contains the whole id, so it can only be
// taken by somebody who chose it on purpose.
const buildUsernameCandidates = (discordUser) => {
  const base = (discordUser.username || '')
    .toLowerCase()
    .replace(/[^a-z0-9._]/g, '')
    .replace(/[._]{2,}/g, '_')
    .replace(/^[._]+|[._]+$/g, '');

  const candidates = [];
  if (base.length >= 3 && base.length <= 32) {
    candidates.push(base);
  }
  if (base) {
    const shortBase = base.slice(0, 27).replace(/[._]+$/, '');
    candidates.push(`${shortBase}_${discordUser.id.slice(-4)}`);
  }
  candidates.push(`discord_${discordUser.id}`);

  return candidates;
};

const buildProfileValues = (discordUser) => ({
  discordUsername: discordUser.username,
  discordDisplayName: (discordUser.global_name || '').trim().slice(0, 128) || discordUser.username,
  discordAvatar: AVATAR_HASH_REGEX.test(discordUser.avatar || '') ? discordUser.avatar : null,
});

const buildAvatarUrl = (user) =>
  user.discordId && user.discordAvatar
    ? `https://cdn.discordapp.com/avatars/${user.discordId}/${user.discordAvatar}.png?size=128`
    : null;

module.exports = {
  SCOPES,

  isSnowflake,
  getRecheckSeconds,
  getInvalidVariables,
  isEnabled,
  isEnforced,
  isEmergencyUser,
  isMemberAuthorized,
  encryptToken,
  decryptToken,
  buildPlaceholderEmail,
  isPlaceholderEmail,
  buildUsernameCandidates,
  buildProfileValues,
  buildAvatarUrl,
};
