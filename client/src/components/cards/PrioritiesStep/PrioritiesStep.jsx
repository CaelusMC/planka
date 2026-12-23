/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { Icon, Menu } from 'semantic-ui-react';
import { Popup } from '../../../lib/custom-ui';

import { NO_PRIORITY, PRIORITIES } from '../../../constants/CardPriorities';
import PriorityChip from '../PriorityChip';

import styles from './PrioritiesStep.module.scss';

// One level for a card, or several for a filter: what a click means is up to the
// caller, which decides whether to close as well
const PrioritiesStep = React.memo(({ currentValues, title, onSelect, onBack }) => {
  const [t] = useTranslation();

  const handleSelectClick = useCallback(
    (_, { value }) => {
      onSelect(value);
    },
    [onSelect],
  );

  return (
    <>
      <Popup.Header onBack={onBack}>
        {t(title, {
          context: 'title',
        })}
      </Popup.Header>
      <Popup.Content>
        <Menu secondary vertical className={styles.menu}>
          {[...PRIORITIES, NO_PRIORITY].map((value) => {
            const isActive = currentValues.includes(value);

            return (
              <Menu.Item
                key={value}
                as="button"
                type="button"
                value={value}
                active={isActive}
                aria-pressed={isActive}
                className={styles.menuItem}
                onClick={handleSelectClick}
              >
                {value === NO_PRIORITY ? (
                  t('common.noPriority')
                ) : (
                  <PriorityChip value={value} size="tiny" />
                )}
                {isActive && <Icon fitted name="check" className={styles.menuItemIcon} />}
              </Menu.Item>
            );
          })}
        </Menu>
      </Popup.Content>
    </>
  );
});

PrioritiesStep.propTypes = {
  currentValues: PropTypes.arrayOf(PropTypes.oneOf([...PRIORITIES, NO_PRIORITY])).isRequired,
  title: PropTypes.string,
  onSelect: PropTypes.func.isRequired,
  onBack: PropTypes.func,
};

PrioritiesStep.defaultProps = {
  title: 'common.priority',
  onBack: undefined,
};

export default PrioritiesStep;
