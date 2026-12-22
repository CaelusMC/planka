/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React from 'react';
import PropTypes from 'prop-types';
import { Tab } from 'semantic-ui-react';

import styles from './SettingsLayout.module.scss';

// Sections on the left, one of them on the right. The frame keeps its size, so going
// through the sections never moves the controls under the pointer.
const SettingsLayout = React.memo(({ title, panes, defaultActiveIndex, onTabChange }) => (
  <div className={styles.wrapper}>
    <h2 className={styles.title}>{title}</h2>
    <Tab
      menu={{ secondary: true, className: styles.menu }}
      panes={panes}
      defaultActiveIndex={defaultActiveIndex}
      className={styles.content}
      onTabChange={onTabChange}
    />
  </div>
));

SettingsLayout.propTypes = {
  title: PropTypes.string.isRequired,
  panes: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  defaultActiveIndex: PropTypes.number,
  onTabChange: PropTypes.func,
};

SettingsLayout.defaultProps = {
  defaultActiveIndex: undefined,
  onTabChange: undefined,
};

export default SettingsLayout;
