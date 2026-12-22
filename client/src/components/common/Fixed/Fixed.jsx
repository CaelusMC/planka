/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React from 'react';
import { useSelector } from 'react-redux';

import selectors from '../../../selectors';
import Header from '../Header';
import Sidebar from '../Sidebar';
import Project from '../../projects/Project';
import BoardActions from '../../boards/BoardActions';

import styles from './Fixed.module.scss';

const Fixed = React.memo(() => {
  const { projectId } = useSelector(selectors.selectPath);
  const board = useSelector(selectors.selectCurrentBoard);

  return (
    <>
      <Sidebar />
      <div className={styles.wrapper}>
        <Header />
        {board && !board.isFetching && <BoardActions />}
      </div>
      {projectId && <Project />}
    </>
  );
});

export default Fixed;
