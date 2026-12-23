/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import { NO_PRIORITY } from '../constants/CardPriorities';

export default (cards, priorities) =>
  priorities.length === 0
    ? cards
    : cards.filter((card) => priorities.includes(card.priority || NO_PRIORITY));
