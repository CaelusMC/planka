/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useMemo } from 'react';
import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';
import { Link } from 'react-router';

import selectors from '../../../selectors';
import Paths from '../../../constants/Paths';

import styles from './BoardLink.module.scss';

const BoardLink = React.memo(({ id }) => {
  const selectBoardById = useMemo(() => selectors.makeSelectBoardById(), []);

  const board = useSelector((state) => selectBoardById(state, id));

  if (!board || !board.isPersisted) {
    return null;
  }

  return (
    <Link to={Paths.BOARDS.replace(':id', id)} title={board.name} className={styles.wrapper}>
      {board.name}
    </Link>
  );
});

BoardLink.propTypes = {
  id: PropTypes.string.isRequired,
};

export default BoardLink;
