/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

export const CardOrders = {
  POSITION: 'position',
  DUE_DATE: 'dueDate',
  NAME: 'name',
  NEWEST: 'newest',
};

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

const compareDueDates = (a, b) => {
  if (!a.dueDate || !b.dueDate) {
    return !a.dueDate - !b.dueDate;
  }

  return a.dueDate - b.dueDate;
};

const COMPARATOR_BY_ORDER = {
  [CardOrders.DUE_DATE]: compareDueDates,
  [CardOrders.NAME]: (a, b) => collator.compare(a.name, b.name),
  // A card that is still being created has no date yet, and is the newest there is
  [CardOrders.NEWEST]: (a, b) => (b.createdAt || Infinity) - (a.createdAt || Infinity) || 0,
};

// Equal cards keep their manual order, since Array#sort is stable.
export const sortCardIds = (cardIds, cardsById, order) => {
  const comparator = COMPARATOR_BY_ORDER[order];

  if (!comparator || !cardIds) {
    return cardIds;
  }

  return cardIds
    .filter((id) => cardsById[id])
    .sort((idA, idB) => comparator(cardsById[idA], cardsById[idB]));
};
