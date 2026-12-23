/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { Icon } from 'semantic-ui-react';

import {
  ICON_BY_PRIORITY,
  LABEL_BY_PRIORITY,
  NO_PRIORITY,
  PRIORITIES,
} from '../../../../constants/CardPriorities';
import Bar from './Bar';

import styles from './Breakdown.module.scss';

const Breakdown = React.memo(({ counts, priorityBreakdown }) => {
  const [t] = useTranslation();

  const total = counts.open + counts.completed;

  if (total === 0) {
    return <p className={styles.empty}>{t('common.noTasksYet')}</p>;
  }

  const renderRow = (key, label, value, rowTotal, className, icon) => (
    <div key={key} className={styles.row}>
      <dt className={styles.label}>
        {icon && <Icon fitted name={icon} className={styles.icon} />}
        {label}
      </dt>
      <dd className={styles.value}>{value}</dd>
      <Bar value={value} total={rowTotal} className={className} />
    </div>
  );

  return (
    <>
      <h3 className={styles.title}>{t('common.byStatus')}</h3>
      <dl className={styles.rows}>
        {renderRow('open', t('common.openTasks'), counts.open, total)}
        {renderRow('overdue', t('common.ofWhichOverdue'), counts.overdue, total, styles.barOverdue)}
        {renderRow(
          'completed',
          t('common.completedTasks'),
          counts.completed,
          total,
          styles.barCompleted,
        )}
      </dl>
      <h3 className={styles.title}>{t('common.openTasksByPriority')}</h3>
      {counts.open === 0 ? (
        <p className={styles.empty}>{t('common.noOpenTasks')}</p>
      ) : (
        <dl className={styles.rows}>
          {[...PRIORITIES, NO_PRIORITY].map((priority) =>
            renderRow(
              priority,
              t(LABEL_BY_PRIORITY[priority]),
              priorityBreakdown[priority],
              counts.open,
              styles[`bar_${priority}`],
              ICON_BY_PRIORITY[priority],
            ),
          )}
        </dl>
      )}
    </>
  );
});

Breakdown.propTypes = {
  counts: PropTypes.objectOf(PropTypes.number).isRequired,
  priorityBreakdown: PropTypes.objectOf(PropTypes.number).isRequired,
};

export default Breakdown;
