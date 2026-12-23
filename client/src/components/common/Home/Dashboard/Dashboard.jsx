/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useEffect } from 'react';
import classNames from 'classnames';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import selectors from '../../../../selectors';
import entryActions from '../../../../entry-actions';
import { DEFAULT_TASKS_LIMIT } from '../../../../reducers/dashboard';
import { DashboardScopes } from '../../../../constants/Enums';
import CardRows from './CardRows';
import ProjectsProgress from './ProjectsProgress';
import Breakdown from './Breakdown';

import styles from './Dashboard.module.scss';

const REFRESH_INTERVAL = 60 * 1000;
const EXPANDED_TASKS_LIMIT = 100;

const LABEL_BY_SCOPE = {
  [DashboardScopes.PERSONAL]: 'common.myTasks',
  [DashboardScopes.OVERVIEW]: 'common.overview',
};

const FIGURES = [
  { key: 'open', label: 'common.openTasks' },
  { key: 'completed', label: 'common.completedTasks' },
  { key: 'overdue', label: 'common.overdueTasks', isAlarming: true },
  { key: 'urgent', label: 'common.openUrgentTasks', isAlarming: true },
];

const Dashboard = React.memo(() => {
  const { scope, tasksLimit, data, isFetching, error } = useSelector(selectors.selectDashboard);

  const dispatch = useDispatch();
  const [t] = useTranslation();

  useEffect(() => {
    dispatch(entryActions.fetchDashboard({ tasksLimit: DEFAULT_TASKS_LIMIT }));

    // Deadlines pass without anybody changing anything
    const refresh = () => {
      if (!document.hidden) {
        dispatch(entryActions.fetchDashboard());
      }
    };

    const interval = setInterval(refresh, REFRESH_INTERVAL);
    document.addEventListener('visibilitychange', refresh);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [dispatch]);

  const handleScopeClick = useCallback(
    ({ currentTarget: { value } }) => {
      dispatch(entryActions.fetchDashboard({ scope: value, tasksLimit: DEFAULT_TASKS_LIMIT }));
    },
    [dispatch],
  );

  const handleRetryClick = useCallback(() => {
    dispatch(entryActions.fetchDashboard());
  }, [dispatch]);

  const handleShowAllClick = useCallback(() => {
    dispatch(entryActions.fetchDashboard({ tasksLimit: EXPANDED_TASKS_LIMIT }));
  }, [dispatch]);

  const isOverview = scope === DashboardScopes.OVERVIEW;

  let contentNode;
  if (data) {
    contentNode = (
      <>
        <dl className={styles.figures}>
          {FIGURES.map(({ key, label, isAlarming }) => (
            <div key={key} className={styles.figure}>
              <dt className={styles.figureLabel}>{t(label)}</dt>
              <dd
                className={classNames(
                  styles.figureValue,
                  isAlarming && data.counts[key] > 0 && styles.figureValueAlarming,
                )}
              >
                {data.counts[key]}
              </dd>
            </div>
          ))}
        </dl>
        <div className={styles.columns}>
          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>
              {t(isOverview ? 'common.tasksToFollow' : 'common.myTasks')}
            </h2>
            <CardRows
              withContext
              items={data.tasks}
              emptyMessage={isOverview ? 'common.noTasksToFollow' : 'common.noOpenTasksAssigned'}
            />
            {data.tasksTotal > data.tasks.length &&
              (tasksLimit < EXPANDED_TASKS_LIMIT ? (
                <button type="button" className={styles.moreButton} onClick={handleShowAllClick}>
                  {t('action.showAllTasks', { count: data.tasksTotal })}
                </button>
              ) : (
                <p className={styles.note}>
                  {t('common.shownTasksOfTotal', {
                    shown: data.tasks.length,
                    total: data.tasksTotal,
                  })}
                </p>
              ))}
          </section>
          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>{t('common.upcomingDueDates')}</h2>
            <CardRows items={data.upcomingDue} emptyMessage="common.nothingDueNextWeek" />
          </section>
        </div>
        <div className={styles.columnsEven}>
          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>{t('common.projectsProgress')}</h2>
            <ProjectsProgress items={data.projects} />
          </section>
          <section className={styles.panel}>
            <h2 className={styles.panelTitle}>{t('common.tasksByStatusAndPriority')}</h2>
            <Breakdown counts={data.counts} priorityBreakdown={data.priorityBreakdown} />
          </section>
        </div>
      </>
    );
  } else if (isFetching || !error) {
    contentNode = (
      <div role="status" aria-label={t('common.loadingDashboard')}>
        <div className={styles.figures}>
          {FIGURES.map(({ key }) => (
            <div key={key} className={classNames(styles.skeleton, styles.skeletonFigure)} />
          ))}
        </div>
        <div className={styles.columns}>
          <div className={classNames(styles.skeleton, styles.skeletonPanel)} />
          <div className={classNames(styles.skeleton, styles.skeletonPanel)} />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <h1 className={styles.title}>{t('common.home')}</h1>
        {(isOverview || (data && data.canViewOverview)) && (
          <div className={styles.scopes}>
            {Object.values(DashboardScopes).map((value) => (
              <button
                key={value}
                type="button"
                value={value}
                aria-pressed={value === scope}
                disabled={value === scope}
                className={classNames(styles.scope, value === scope && styles.scopeActive)}
                onClick={handleScopeClick}
              >
                {t(LABEL_BY_SCOPE[value])}
              </button>
            ))}
          </div>
        )}
      </div>
      {error && !(isFetching && !data) && (
        <div role="alert" className={styles.error}>
          {t(data ? 'common.dashboardIsOutOfDate' : 'common.dashboardCouldNotBeLoaded')}
          <button
            type="button"
            disabled={isFetching}
            className={styles.retryButton}
            onClick={handleRetryClick}
          >
            {t('action.retry')}
          </button>
        </div>
      )}
      {contentNode}
    </div>
  );
});

export default Dashboard;
