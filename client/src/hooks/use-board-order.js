/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import { useCallback, useSyncExternalStore } from 'react';
import { useSelector } from 'react-redux';

import selectors from '../selectors';
import createPersistedStore from '../utils/create-persisted-store';
import { CardOrders } from '../utils/card-orders';

// Personal to the reader: sorting never changes the positions everyone else sees.
const orderByBoardIdStore = createPersistedStore('cardOrderByBoardId', {});

export default () => {
  const { boardId } = useSelector(selectors.selectPath);

  const order = useSyncExternalStore(
    orderByBoardIdStore.subscribe,
    () => orderByBoardIdStore.get()[boardId] || CardOrders.POSITION,
  );

  const setOrder = useCallback(
    (nextOrder) => {
      const { [boardId]: _, ...orderByBoardId } = orderByBoardIdStore.get();

      if (nextOrder !== CardOrders.POSITION) {
        orderByBoardId[boardId] = nextOrder;
      }

      orderByBoardIdStore.set(orderByBoardId);
    },
    [boardId],
  );

  return [order, setOrder];
};
