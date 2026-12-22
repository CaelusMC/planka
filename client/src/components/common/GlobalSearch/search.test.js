/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import { Orders, search } from './search';

const ITEMS = [
  { id: 'inside', name: 'Subserver', description: '' },
  { id: 'word', name: 'Restart server', dueDate: new Date(2030, 1, 2) },
  { id: 'start', name: 'Server costs', dueDate: new Date(2030, 1, 1) },
  {
    id: 'details',
    name: 'Costs',
    description: 'Every server we rent',
    createdAt: new Date(2030, 1, 1),
  },
  { id: 'none', name: 'Logo', description: 'New colors' },
];

const searchIds = (query, order = Orders.RELEVANCE) =>
  search(ITEMS, query, order).map(({ id }) => id);

describe('search', () => {
  test('returns everything for a blank query', () => {
    expect(searchIds('  ')).toHaveLength(ITEMS.length);
  });

  test('ranks name matches above description matches, earlier ones first', () => {
    expect(searchIds('SERVER')).toEqual(['start', 'word', 'inside', 'details']);
  });

  test('requires every word to match', () => {
    expect(searchIds('server costs')).toEqual(['start', 'details']);
  });

  test('sorts by due date with undated items last', () => {
    expect(searchIds('server', Orders.DUE_DATE).slice(0, 2)).toEqual(['start', 'word']);
  });

  test('sorts by creation time with the newest first', () => {
    expect(searchIds('server', Orders.NEWEST)[0]).toBe('details');
  });
});
