/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import Paths from '../../../../constants/Paths';
import DueDateChip from '../../../cards/DueDateChip';
import PriorityChip from '../../../cards/PriorityChip';

import styles from './CardRows.module.scss';

const CardRows = React.memo(({ items, emptyMessage, withContext }) => {
  const [t] = useTranslation();

  if (items.length === 0) {
    return <p className={styles.empty}>{t(emptyMessage)}</p>;
  }

  return (
    <ul className={styles.list}>
      {items.map((item) => (
        <li key={item.id}>
          <Link to={Paths.CARDS.replace(':id', item.id)} className={styles.row}>
            <span className={styles.text}>
              <span title={item.name} className={styles.name}>
                {item.name}
              </span>
              <span className={styles.context}>
                {withContext
                  ? `${item.projectName} / ${item.boardName}, ${item.listName}`
                  : item.boardName}
              </span>
            </span>
            <span className={styles.facts}>
              {item.priority && <PriorityChip value={item.priority} size="tiny" />}
              {item.dueDate && (
                <DueDateChip
                  withStatus
                  value={new Date(item.dueDate)}
                  size="tiny"
                  isCompleted={!!item.isDueCompleted}
                />
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
});

CardRows.propTypes = {
  items: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  emptyMessage: PropTypes.string.isRequired,
  withContext: PropTypes.bool,
};

CardRows.defaultProps = {
  withContext: false,
};

export default CardRows;
