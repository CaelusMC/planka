/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback } from 'react';
import classNames from 'classnames';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Icon } from 'semantic-ui-react';
import { Tooltip } from '../../../../lib/custom-ui';

import selectors from '../../../../selectors';
import entryActions from '../../../../entry-actions';
import { HomeViews, ProjectOrders } from '../../../../constants/Enums';
import { HomeViewIcons } from '../../../../constants/Icons';

import styles from './RightSide.module.scss';

const TOOLTIP_BY_VIEW = {
  [HomeViews.GRID_PROJECTS]: 'action.switchToGridProjectsView',
  [HomeViews.GROUPED_PROJECTS]: 'action.switchToGroupedProjectsView',
};

const LABEL_BY_ORDER = {
  [ProjectOrders.BY_DEFAULT]: 'common.defaultOrder',
  [ProjectOrders.ALPHABETICALLY]: 'common.nameOrder',
  [ProjectOrders.BY_CREATION_TIME]: 'common.creationTimeOrder',
};

const RightSide = React.memo(() => {
  const currentView = useSelector(selectors.selectHomeView); // TODO: rename?
  const currentOrder = useSelector(selectors.selectProjectsOrder); // TODO: rename?
  const isHiddenVisible = useSelector(selectors.selectIsHiddenProjectsVisible);

  const dispatch = useDispatch();
  const [t] = useTranslation();

  const handleSelectViewClick = useCallback(
    ({ currentTarget: { value: view } }) => {
      dispatch(entryActions.updateHomeView(view));
    },
    [dispatch],
  );

  const handleSelectOrderClick = useCallback(
    ({ currentTarget: { value: order } }) => {
      dispatch(entryActions.updateProjectsOrder(order));
    },
    [dispatch],
  );

  const handleToggleHiddenClick = useCallback(() => {
    dispatch(entryActions.toggleHiddenProjects(!isHiddenVisible));
  }, [isHiddenVisible, dispatch]);

  const hiddenLabel = t(
    isHiddenVisible ? 'action.hideHiddenProjects' : 'common.showHiddenProjects',
  );

  return (
    <div className={styles.wrapper}>
      <Tooltip content={hiddenLabel}>
        <button
          type="button"
          aria-label={hiddenLabel}
          aria-pressed={isHiddenVisible}
          className={classNames(styles.button, isHiddenVisible && styles.buttonActive)}
          onClick={handleToggleHiddenClick}
        >
          <Icon fitted name={isHiddenVisible ? 'eye' : 'eye slash'} />
        </button>
      </Tooltip>
      <div
        role="group"
        aria-label={t('common.selectOrder', { context: 'title' })}
        className={styles.segmented}
      >
        {Object.values(ProjectOrders).map((order) => (
          <button
            key={order}
            type="button"
            value={order}
            aria-pressed={order === currentOrder}
            className={classNames(styles.segment, order === currentOrder && styles.segmentActive)}
            onClick={handleSelectOrderClick}
          >
            {t(LABEL_BY_ORDER[order])}
          </button>
        ))}
      </div>
      <div className={styles.segmented}>
        {[HomeViews.GRID_PROJECTS, HomeViews.GROUPED_PROJECTS].map((view) => (
          <Tooltip key={view} content={t(TOOLTIP_BY_VIEW[view])} disabled={view === currentView}>
            <button
              type="button"
              value={view}
              aria-label={t(TOOLTIP_BY_VIEW[view])}
              aria-pressed={view === currentView}
              className={classNames(styles.segment, view === currentView && styles.segmentActive)}
              onClick={handleSelectViewClick}
            >
              <Icon fitted name={HomeViewIcons[view]} />
            </button>
          </Tooltip>
        ))}
      </div>
    </div>
  );
});

export default RightSide;
