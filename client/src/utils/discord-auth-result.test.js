/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import { getDiscordMessageKey, parseDiscordAuthResult } from './discord-auth-result';

describe('parseDiscordAuthResult', () => {
  test('reads each outcome', () => {
    expect(parseDiscordAuthResult('?discord=complete')).toEqual({ isTicketIssued: true });
    expect(parseDiscordAuthResult('?discordLinked=true')).toEqual({ isLinked: true });
    expect(parseDiscordAuthResult('?discordError=cancelled')).toEqual({ errorCode: 'cancelled' });
  });

  test('ignores an ordinary address', () => {
    expect(parseDiscordAuthResult('')).toBeNull();
    expect(parseDiscordAuthResult('?discord=other')).toBeNull();
  });
});

describe('getDiscordMessageKey', () => {
  test('falls back for codes it does not know', () => {
    expect(getDiscordMessageKey('cancelled')).toBe('common.discordLoginCancelled');
    expect(getDiscordMessageKey('constructor')).toBe('common.discordLoginFailed');
  });
});
