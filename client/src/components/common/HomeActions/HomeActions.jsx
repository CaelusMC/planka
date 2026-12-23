/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React from 'react';
import { useTranslation } from 'react-i18next';

import Filters from './Filters';
import RightSide from './RightSide';

import styles from './HomeActions.module.scss';

const HomeActions = React.memo(() => {
  const [t] = useTranslation();

  return (
    <div className={styles.wrapper}>
      <h2 className={styles.title}>{t('common.projectsAndBoards')}</h2>
      <Filters />
      <RightSide />
    </div>
  );
});

export default HomeActions;
