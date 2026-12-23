/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import { CardPriorities } from './Enums';

// Stands for a card without a priority wherever a value is needed: filters, menus
// and the figures of the dashboard. The card itself holds null.
export const NO_PRIORITY = 'none';

// From the most to the least pressing
export const PRIORITIES = [
  CardPriorities.URGENT,
  CardPriorities.HIGH,
  CardPriorities.MEDIUM,
  CardPriorities.LOW,
];

export const WEIGHT_BY_PRIORITY = {
  [CardPriorities.URGENT]: 4,
  [CardPriorities.HIGH]: 3,
  [CardPriorities.MEDIUM]: 2,
  [CardPriorities.LOW]: 1,
};

export const LABEL_BY_PRIORITY = {
  [CardPriorities.URGENT]: 'common.urgentPriority',
  [CardPriorities.HIGH]: 'common.highPriority',
  [CardPriorities.MEDIUM]: 'common.mediumPriority',
  [CardPriorities.LOW]: 'common.lowPriority',
  [NO_PRIORITY]: 'common.noPriority',
};

// The shape tells the levels apart without the colour
export const ICON_BY_PRIORITY = {
  [CardPriorities.URGENT]: 'angle double up',
  [CardPriorities.HIGH]: 'angle up',
  [CardPriorities.MEDIUM]: 'minus',
  [CardPriorities.LOW]: 'angle down',
};
