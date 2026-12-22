/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import { shallowEqual, useSelector } from 'react-redux';

import { sortCardIds } from '../utils/card-orders';
import useBoardOrder from './use-board-order';

export default (cardIds) => {
  const [order] = useBoardOrder();

  return useSelector(({ orm }) => sortCardIds(cardIds, orm.Card.itemsById, order), shallowEqual);
};
