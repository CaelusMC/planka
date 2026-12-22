/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import buildSearchParts from '../../../utils/build-search-parts';

export const Scopes = {
  ALL: 'all',
  CARDS: 'cards',
  BOARDS: 'boards',
  PROJECTS: 'projects',
};

export const Orders = {
  RELEVANCE: 'relevance',
  DUE_DATE: 'dueDate',
  NEWEST: 'newest',
};

const scorePart = (part, name, details) => {
  const index = name.indexOf(part);

  if (index === 0) {
    return 4;
  }

  if (index > 0) {
    return /[\p{L}\p{N}]/u.test(name[index - 1]) ? 2 : 3;
  }

  return details.includes(part) ? 1 : 0;
};

// Every word has to match somewhere; the earlier in the name, the better.
const scoreItem = (parts, { name, description }) => {
  const lowerCaseName = name.toLowerCase();
  const lowerCaseDescription = description ? description.toLowerCase() : '';

  let total = 0;
  for (let i = 0; i < parts.length; i += 1) {
    const score = scorePart(parts[i], lowerCaseName, lowerCaseDescription);

    if (score === 0) {
      return 0;
    }

    total += score;
  }

  return total;
};

const compareDueDates = (a, b) => {
  if (!a.dueDate || !b.dueDate) {
    return !a.dueDate - !b.dueDate;
  }

  return a.dueDate - b.dueDate;
};

const COMPARATOR_BY_ORDER = {
  [Orders.RELEVANCE]: () => 0,
  [Orders.DUE_DATE]: compareDueDates,
  [Orders.NEWEST]: (a, b) => (b.createdAt || 0) - (a.createdAt || 0),
};

export const search = (items, query, order) => {
  const parts = buildSearchParts(query);

  if (parts.length === 0) {
    return items;
  }

  return items
    .map((item) => ({ item, score: scoreItem(parts, item) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => COMPARATOR_BY_ORDER[order](a.item, b.item) || b.score - a.score)
    .map(({ item }) => item);
};
