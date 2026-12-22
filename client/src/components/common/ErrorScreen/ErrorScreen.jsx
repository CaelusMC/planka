/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { Button } from 'semantic-ui-react';

import history from '../../../history';
import Paths from '../../../constants/Paths';

import styles from './ErrorScreen.module.scss';

const ErrorScreen = React.memo(({ message }) => {
  const [t] = useTranslation();

  const handleBackClick = useCallback(() => {
    history.back();
  }, []);

  const handleHomeClick = useCallback(() => {
    history.push(Paths.ROOT);
  }, []);

  return (
    <div className={styles.wrapper}>
      <h1 className={styles.title}>
        {t('common.whoops', {
          context: 'title',
        })}
      </h1>
      <p className={styles.text}>
        {t(message, {
          context: 'title',
        })}
      </p>
      <div>
        <Button primary content={t('action.goHome')} onClick={handleHomeClick} />
        {window.history.length > 1 && (
          <Button content={t('action.goBack')} onClick={handleBackClick} />
        )}
      </div>
    </div>
  );
});

ErrorScreen.propTypes = {
  message: PropTypes.string,
};

ErrorScreen.defaultProps = {
  message: 'common.pageNotFound',
};

export default ErrorScreen;
