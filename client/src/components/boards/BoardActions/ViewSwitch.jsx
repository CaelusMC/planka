/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback } from 'react';
import classNames from 'classnames';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Icon } from 'semantic-ui-react';
import { Tooltip } from '../../../lib/custom-ui';

import selectors from '../../../selectors';
import entryActions from '../../../entry-actions';
import { BoardContexts, BoardViews } from '../../../constants/Enums';
import { BoardViewIcons } from '../../../constants/Icons';

import styles from './ViewSwitch.module.scss';

// One complete sentence per view rather than a view name interpolated into a
// frame. A name that has to fit a slot has to be inflected to fit it, and the
// frame is not the same shape in every language.
const TOOLTIP_BY_VIEW = {
  [BoardViews.KANBAN]: 'action.switchToKanbanView',
  [BoardViews.GRID]: 'action.switchToGridView',
  [BoardViews.LIST]: 'action.switchToListView',
};

const ViewSwitch = React.memo(() => {
  const board = useSelector(selectors.selectCurrentBoard);

  const dispatch = useDispatch();
  const [t] = useTranslation();

  const handleSelectClick = useCallback(
    ({ currentTarget: { value: view } }) => {
      dispatch(entryActions.updateViewInCurrentBoard(view));
    },
    [dispatch],
  );

  const views = [BoardViews.GRID, BoardViews.LIST];
  if (board.context === BoardContexts.BOARD) {
    views.unshift(BoardViews.KANBAN);
  }

  return (
    <div className={styles.wrapper}>
      {views.map((view) => (
        <Tooltip key={view} content={t(TOOLTIP_BY_VIEW[view])} disabled={view === board.view}>
          <button
            type="button"
            value={view}
            aria-label={t(TOOLTIP_BY_VIEW[view])}
            aria-pressed={view === board.view}
            className={classNames(styles.button, view === board.view && styles.buttonActive)}
            onClick={handleSelectClick}
          >
            <Icon fitted name={BoardViewIcons[view]} />
          </button>
        </Tooltip>
      ))}
    </div>
  );
});

export default ViewSwitch;
