/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useSelector } from 'react-redux';
import { Link } from 'react-router';

import selectors from '../../../selectors';
import Paths from '../../../constants/Paths';

import styles from './BoardLink.module.scss';

const BoardLink = React.memo(({ id }) => {
  const selectBoardById = useMemo(() => selectors.makeSelectBoardById(), []);

  const selectNotificationsTotalByBoardId = useMemo(
    () => selectors.makeSelectNotificationsTotalByBoardId(),
    [],
  );

  const board = useSelector((state) => selectBoardById(state, id));
  const notificationsTotal = useSelector((state) => selectNotificationsTotalByBoardId(state, id));
  const isActive = useSelector((state) => id === selectors.selectPath(state).boardId);

  if (!board) {
    return null;
  }

  const contentNode = (
    <>
      <span className={styles.name}>{board.name}</span>
      {notificationsTotal > 0 && <span className={styles.notifications}>{notificationsTotal}</span>}
    </>
  );

  return board.isPersisted ? (
    <Link
      to={Paths.BOARDS.replace(':id', id)}
      title={board.name}
      aria-current={isActive ? 'page' : undefined}
      className={classNames(styles.wrapper, isActive && styles.wrapperActive)}
    >
      {contentNode}
    </Link>
  ) : (
    <span className={classNames(styles.wrapper, styles.wrapperPending)}>{contentNode}</span>
  );
});

BoardLink.propTypes = {
  id: PropTypes.string.isRequired,
};

export default BoardLink;
