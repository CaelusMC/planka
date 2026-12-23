/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import upperFirst from 'lodash/upperFirst';
import React from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useTranslation } from 'react-i18next';
import { Icon } from 'semantic-ui-react';

import { ICON_BY_PRIORITY, LABEL_BY_PRIORITY, PRIORITIES } from '../../../constants/CardPriorities';

import styles from './PriorityChip.module.scss';

const Sizes = {
  TINY: 'tiny',
  SMALL: 'small',
};

const PriorityChip = React.memo(({ value, size }) => {
  const [t] = useTranslation();
  const label = t(LABEL_BY_PRIORITY[value]);

  return (
    <span
      title={`${t('common.priority')}: ${label}`}
      className={classNames(
        styles.wrapper,
        styles[`wrapper${upperFirst(size)}`],
        styles[`wrapper${upperFirst(value)}`],
      )}
    >
      <Icon fitted name={ICON_BY_PRIORITY[value]} className={styles.icon} />
      {label}
    </span>
  );
});

PriorityChip.propTypes = {
  value: PropTypes.oneOf(PRIORITIES).isRequired,
  size: PropTypes.oneOf(Object.values(Sizes)),
};

PriorityChip.defaultProps = {
  size: Sizes.SMALL,
};

export default PriorityChip;
