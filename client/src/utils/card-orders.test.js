/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import { CardOrders, sortCardIds } from './card-orders';

const CARDS_BY_ID = {
  1: { name: 'Card 10', createdAt: new Date(2030, 0, 1) },
  2: { name: 'card 2', createdAt: new Date(2030, 0, 3), dueDate: new Date(2030, 5, 2) },
  3: { name: 'Áccent', createdAt: new Date(2030, 0, 2), dueDate: new Date(2030, 5, 1) },
};

const sort = (order, ids = ['1', '2', '3']) => sortCardIds(ids, CARDS_BY_ID, order);

describe('sortCardIds', () => {
  test('leaves the manual order untouched', () => {
    const ids = ['2', '1'];
    expect(sort(CardOrders.POSITION, ids)).toBe(ids);
  });

  test('sorts by due date with undated cards last', () => {
    expect(sort(CardOrders.DUE_DATE)).toEqual(['3', '2', '1']);
  });

  test('sorts by name naturally', () => {
    expect(sort(CardOrders.NAME)).toEqual(['3', '2', '1']);
  });

  test('sorts by creation time with the newest first', () => {
    expect(sort(CardOrders.NEWEST)).toEqual(['2', '3', '1']);
  });

  test('sorts by priority and leaves equal levels in manual order', () => {
    const cardsById = {
      1: { priority: null },
      2: { priority: 'low' },
      3: { priority: 'urgent' },
      4: {},
      5: { priority: 'urgent' },
      6: { priority: 'medium' },
      7: { priority: 'high' },
    };
    const ids = ['1', '2', '3', '4', '5', '6', '7'];

    expect(sortCardIds(ids, cardsById, CardOrders.PRIORITY_DESC)).toEqual([
      '3',
      '5',
      '7',
      '6',
      '2',
      '1',
      '4',
    ]);
    expect(sortCardIds(ids, cardsById, CardOrders.PRIORITY_ASC)).toEqual([
      '1',
      '4',
      '2',
      '6',
      '7',
      '3',
      '5',
    ]);
  });

  test('skips cards that are gone and does not change its input', () => {
    const ids = ['4', '1', '2'];
    expect(sort(CardOrders.NAME, ids)).toEqual(['2', '1']);
    expect(ids).toEqual(['4', '1', '2']);
  });
});
