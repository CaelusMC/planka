/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Icon, Loader, Modal } from 'semantic-ui-react';
import { push } from '../../../lib/redux-router';

import selectors from '../../../selectors';
import Paths from '../../../constants/Paths';
import ProjectTile from '../../projects/ProjectTile';
import useCardIndex from './use-card-index';
import { Orders, Scopes, search } from './search';

import styles from './GlobalSearch.module.scss';

const RESULTS_LIMIT = 60;

const LABEL_BY_SCOPE = {
  [Scopes.ALL]: 'common.all',
  [Scopes.CARDS]: 'common.cards',
  [Scopes.BOARDS]: 'common.boards',
  [Scopes.PROJECTS]: 'common.projects',
};

const LABEL_BY_ORDER = {
  [Orders.RELEVANCE]: 'common.relevanceOrder',
  [Orders.DUE_DATE]: 'common.dueDateOrder',
  [Orders.NEWEST]: 'common.newestOrder',
};

const GlobalSearch = React.memo(({ onClose }) => {
  const places = useSelector(selectors.selectProjectsToBoardsForCurrentUser);

  const dispatch = useDispatch();
  const [t] = useTranslation();

  const [query, setQuery] = useState('');
  const [scope, setScope] = useState(Scopes.ALL);
  const [order, setOrder] = useState(Orders.RELEVANCE);
  const [activeIndex, setActiveIndex] = useState(0);

  const listRef = useRef(null);

  const deferredQuery = useDeferredValue(query.trim());
  const isScopeWithCards = scope === Scopes.ALL || scope === Scopes.CARDS;

  const { projects, boards, boardById } = useMemo(() => {
    const allBoards = places.flatMap((project) =>
      project.boards.map((board) => ({
        id: board.id,
        name: board.name,
        projectId: project.id,
        projectName: project.name,
      })),
    );

    return {
      projects: places.map(({ id, name, description, boards: [firstBoard] }) => ({
        id,
        name,
        description,
        firstBoardId: firstBoard && firstBoard.id,
      })),
      boards: allBoards,
      boardById: Object.fromEntries(allBoards.map((board) => [board.id, board])),
    };
  }, [places]);

  const boardIds = useMemo(() => boards.map(({ id }) => id), [boards]);
  const [cards, isLoading] = useCardIndex(boardIds, isScopeWithCards && deferredQuery.length > 0);

  const groups = useMemo(() => {
    const isIncluded = (value) => scope === Scopes.ALL || scope === value;
    const result = [];

    // Without a query this is a quick switcher, and a pile of arbitrary cards would be noise.
    if (isIncluded(Scopes.CARDS) && deferredQuery) {
      result.push({
        scope: Scopes.CARDS,
        items: search(cards, deferredQuery, order).map((card) => ({
          key: `card:${card.id}`,
          name: card.name,
          path: Paths.CARDS.replace(':id', card.id),
          projectId: card.projectId,
          dueDate: card.dueDate,
          location: [
            boardById[card.boardId]?.projectName,
            boardById[card.boardId]?.name,
            card.listName,
          ]
            .filter(Boolean)
            .join(' / '),
        })),
      });
    }

    if (isIncluded(Scopes.BOARDS)) {
      result.push({
        scope: Scopes.BOARDS,
        items: search(boards, deferredQuery, Orders.RELEVANCE).map((board) => ({
          key: `board:${board.id}`,
          name: board.name,
          path: Paths.BOARDS.replace(':id', board.id),
          projectId: board.projectId,
          location: board.projectName,
        })),
      });
    }

    if (isIncluded(Scopes.PROJECTS)) {
      result.push({
        scope: Scopes.PROJECTS,
        items: search(projects, deferredQuery, Orders.RELEVANCE).map((project) => ({
          key: `project:${project.id}`,
          name: project.name,
          path: project.firstBoardId
            ? Paths.BOARDS.replace(':id', project.firstBoardId)
            : Paths.PROJECTS.replace(':id', project.id),
          projectId: project.id,
          location: project.description,
        })),
      });
    }

    let index = 0;
    return result
      .filter(({ items }) => items.length > 0)
      .map((group) => ({
        ...group,
        total: group.items.length,
        items: group.items.slice(0, RESULTS_LIMIT).map((item) => {
          index += 1;
          return { ...item, index: index - 1 };
        }),
      }));
  }, [scope, order, deferredQuery, cards, boards, projects, boardById]);

  const results = useMemo(() => groups.flatMap(({ items }) => items), [groups]);

  const open = useCallback(
    (item) => {
      dispatch(push(item.path));
      onClose();
    },
    [onClose, dispatch],
  );

  const handleQueryChange = useCallback(({ target: { value } }) => {
    setQuery(value);
  }, []);

  const handleKeyDown = useCallback(
    (event) => {
      switch (event.key) {
        case 'ArrowDown':
        case 'ArrowUp': {
          event.preventDefault();

          if (results.length > 0) {
            const step = event.key === 'ArrowDown' ? 1 : results.length - 1;
            setActiveIndex((prevActiveIndex) => (prevActiveIndex + step) % results.length);
          }

          break;
        }
        case 'Enter':
          event.preventDefault();

          if (results[activeIndex]) {
            open(results[activeIndex]);
          }

          break;
        default:
      }
    },
    [results, activeIndex, open],
  );

  const handleItemClick = useCallback(
    ({ currentTarget: { dataset } }) => {
      open(results[dataset.index]);
    },
    [results, open],
  );

  const handleItemMouseMove = useCallback(({ currentTarget: { dataset } }) => {
    setActiveIndex(Number(dataset.index));
  }, []);

  useEffect(() => {
    setActiveIndex(0);
  }, [deferredQuery, scope, order]);

  useEffect(() => {
    const element = listRef.current.querySelector('[aria-selected="true"]');

    if (element) {
      element.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  return (
    <Modal open centered={false} className={styles.wrapper} onClose={onClose}>
      <div className={styles.field}>
        <Icon fitted name="search" className={styles.fieldIcon} />
        {/* eslint-disable jsx-a11y/no-autofocus */}
        <input
          autoFocus
          type="text"
          role="combobox"
          aria-expanded
          aria-controls="global-search-results"
          aria-activedescendant={
            results[activeIndex] ? `global-search-result-${activeIndex}` : undefined
          }
          aria-label={t('common.searchEverywhere')}
          value={query}
          placeholder={t('common.searchEverywhere')}
          maxLength={128}
          className={styles.input}
          onChange={handleQueryChange}
          onKeyDown={handleKeyDown}
        />
        {/* eslint-enable jsx-a11y/no-autofocus */}
        {isLoading && <Loader active inline size="tiny" />}
        <button
          type="button"
          aria-label={t('action.close')}
          className={styles.closeButton}
          onClick={onClose}
        >
          <Icon fitted name="close" />
        </button>
      </div>
      <div className={styles.controls}>
        <div className={styles.segmented}>
          {Object.values(Scopes).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={value === scope}
              className={classNames(styles.segment, value === scope && styles.segmentActive)}
              onClick={() => setScope(value)}
            >
              {t(LABEL_BY_SCOPE[value])}
            </button>
          ))}
        </div>
        {isScopeWithCards && (
          <div className={styles.orders}>
            {Object.values(Orders).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={value === order}
                className={classNames(styles.order, value === order && styles.orderActive)}
                onClick={() => setOrder(value)}
              >
                {t(LABEL_BY_ORDER[value])}
              </button>
            ))}
          </div>
        )}
      </div>
      <div ref={listRef} id="global-search-results" role="listbox" className={styles.results}>
        {groups.map((group) => (
          <div key={group.scope} role="group" aria-label={t(LABEL_BY_SCOPE[group.scope])}>
            <div className={styles.groupTitle}>
              {t(LABEL_BY_SCOPE[group.scope])}
              {deferredQuery && <span className={styles.groupTotal}>{group.total}</span>}
            </div>
            {group.items.map((item) => (
              // Focus stays in the field, which handles the keyboard for the whole list
              // eslint-disable-next-line jsx-a11y/click-events-have-key-events
              <div
                key={item.key}
                id={`global-search-result-${item.index}`}
                role="option"
                tabIndex={-1}
                aria-selected={item.index === activeIndex}
                data-index={item.index}
                className={classNames(styles.item, item.index === activeIndex && styles.itemActive)}
                onClick={handleItemClick}
                onMouseMove={handleItemMouseMove}
              >
                <ProjectTile id={item.projectId} />
                <span className={styles.itemText}>
                  <span className={styles.itemName}>{item.name}</span>
                  {item.location && <span className={styles.itemLocation}>{item.location}</span>}
                </span>
                {item.dueDate && (
                  <span className={styles.itemDate}>
                    <Icon fitted name="calendar" />
                    {t('format:longDate', { value: item.dueDate, postProcess: 'formatDate' })}
                  </span>
                )}
              </div>
            ))}
          </div>
        ))}
        {results.length === 0 && !isLoading && (
          <div className={styles.empty}>{t('common.nothingFoundTryAnotherWord')}</div>
        )}
      </div>
    </Modal>
  );
});

GlobalSearch.propTypes = {
  onClose: PropTypes.func.isRequired,
};

export default GlobalSearch;
