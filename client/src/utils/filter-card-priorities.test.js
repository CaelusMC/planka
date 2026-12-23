/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import filterCardPriorities from './filter-card-priorities';

const CARDS = [{ priority: 'urgent' }, { priority: 'low' }, { priority: null }, {}];

describe('filterCardPriorities', () => {
  test('does nothing without a selection', () => {
    expect(filterCardPriorities(CARDS, [])).toBe(CARDS);
  });

  test('keeps any of the selected levels', () => {
    expect(filterCardPriorities(CARDS, ['urgent', 'low'])).toEqual([CARDS[0], CARDS[1]]);
  });

  test('treats cards without a priority as a level of their own', () => {
    expect(filterCardPriorities(CARDS, ['none'])).toEqual([CARDS[2], CARDS[3]]);
    expect(filterCardPriorities(CARDS, ['urgent', 'none'])).toHaveLength(3);
  });
});
