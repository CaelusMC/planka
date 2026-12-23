/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import Paths from '../../../../constants/Paths';
import Bar from './Bar';

import styles from './ProjectsProgress.module.scss';

const ProjectsProgress = React.memo(({ items }) => {
  const [t] = useTranslation();

  if (items.length === 0) {
    return <p className={styles.empty}>{t('common.noTasksYet')}</p>;
  }

  return (
    <ul className={styles.list}>
      {items.map(({ id, name, total, completed }) => (
        <li key={id}>
          <Link to={Paths.PROJECTS.replace(':id', id)} className={styles.row}>
            <span title={name} className={styles.name}>
              {name}
            </span>
            <span className={styles.value}>
              {total === 0
                ? t('common.noTasks')
                : t('common.completedOfTotal', {
                    completed,
                    total,
                    percentage: Math.floor((completed / total) * 100),
                  })}
            </span>
            {total > 0 && (
              <span className={styles.bar}>
                <Bar value={completed} total={total} />
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
});

ProjectsProgress.propTypes = {
  items: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
};

export default ProjectsProgress;
