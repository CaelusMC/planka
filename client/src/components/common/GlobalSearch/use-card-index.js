/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import api from '../../../api';
import selectors from '../../../selectors';

const CONCURRENCY = 4;
const CACHE_TTL_MS = 30 * 1000;

const cache = new Map();

const fetchBoardCards = async (boardId, accessToken) => {
  const {
    item: board,
    included: { cards, lists },
  } = await api.getBoard(boardId, false, {
    Authorization: `Bearer ${accessToken}`,
  });

  const listNameById = Object.fromEntries(lists.map(({ id, name }) => [id, name]));

  // Keep only what a result needs, so large boards do not linger in memory.
  return cards.map((card) => ({
    id: card.id,
    name: card.name,
    description: card.description || '',
    dueDate: card.dueDate,
    createdAt: card.createdAt,
    listName: listNameById[card.listId],
    boardId,
    projectId: board.projectId,
  }));
};

const loadBoardCards = (boardId, accessToken) => {
  const key = `${accessToken}:${boardId}`;
  const cached = cache.get(key);

  if (cached && Date.now() - cached.loadedAt < CACHE_TTL_MS) {
    return cached.promise;
  }

  // A board can become unavailable between listing and loading; it simply has no results then.
  const promise = fetchBoardCards(boardId, accessToken).catch(() => {
    cache.delete(key);
    return [];
  });

  cache.set(key, { promise, loadedAt: Date.now() });
  return promise;
};

// The store only ever holds the cards of the open board, so searching across all of them means
// loading the rest on demand. Boards arrive a few at a time and results fill in as they do.
export default (boardIds, isEnabled) => {
  const accessToken = useSelector(selectors.selectAccessToken);

  const [cards, setCards] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  // Compared by content: the selector behind it returns a new array on every store change.
  const boardIdsKey = boardIds.join();

  useEffect(() => {
    if (!isEnabled) {
      return undefined;
    }

    let isCancelled = false;
    const queue = boardIdsKey ? boardIdsKey.split(',') : [];
    const cardsByBoardId = {};

    const work = async () => {
      while (queue.length > 0 && !isCancelled) {
        const boardId = queue.shift();
        // eslint-disable-next-line no-await-in-loop
        cardsByBoardId[boardId] = await loadBoardCards(boardId, accessToken);

        if (!isCancelled) {
          setCards(Object.values(cardsByBoardId).flat());
        }
      }
    };

    setIsLoading(true);

    Promise.all(Array.from({ length: CONCURRENCY }, work)).then(() => {
      if (!isCancelled) {
        setIsLoading(false);
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [boardIdsKey, isEnabled, accessToken]);

  return [cards, isLoading];
};
