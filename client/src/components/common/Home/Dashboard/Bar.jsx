/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';

import styles from './Bar.module.scss';

const Bar = React.memo(({ value, total, className }) => (
  <span aria-hidden className={styles.wrapper}>
    {value > 0 && (
      <span
        className={classNames(styles.fill, className)}
        style={{ width: `${(value / total) * 100}%` }}
      />
    )}
  </span>
));

Bar.propTypes = {
  value: PropTypes.number.isRequired,
  total: PropTypes.number.isRequired,
  className: PropTypes.string,
};

Bar.defaultProps = {
  className: undefined,
};

export default Bar;
