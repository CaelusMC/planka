/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback } from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { Icon, Menu } from 'semantic-ui-react';
import { Popup } from '../../../lib/custom-ui';

import { CardOrders } from '../../../utils/card-orders';

import styles from './SelectOrderStep.module.scss';

export const LABEL_BY_ORDER = {
  [CardOrders.POSITION]: 'common.manualOrder',
  [CardOrders.PRIORITY_DESC]: 'common.priorityDescOrder',
  [CardOrders.PRIORITY_ASC]: 'common.priorityAscOrder',
  [CardOrders.DUE_DATE]: 'common.dueDateOrder',
  [CardOrders.NAME]: 'common.nameOrder',
  [CardOrders.NEWEST]: 'common.newestOrder',
};

const SelectOrderStep = React.memo(({ value, onSelect, onClose }) => {
  const [t] = useTranslation();

  const handleSelectClick = useCallback(
    (_, { value: nextValue }) => {
      onSelect(nextValue);
      onClose();
    },
    [onSelect, onClose],
  );

  return (
    <>
      <Popup.Header>
        {t('common.sortCards', {
          context: 'title',
        })}
      </Popup.Header>
      <Popup.Content>
        <Menu secondary vertical className={styles.menu}>
          {Object.values(CardOrders).map((order) => (
            <Menu.Item
              key={order}
              value={order}
              active={order === value}
              className={styles.menuItem}
              onClick={handleSelectClick}
            >
              {t(LABEL_BY_ORDER[order])}
              {order === value && <Icon fitted name="check" className={styles.menuItemIcon} />}
            </Menu.Item>
          ))}
        </Menu>
        <p className={styles.hint}>{t('common.sortingIsVisibleOnlyToYou')}</p>
      </Popup.Content>
    </>
  );
});

SelectOrderStep.propTypes = {
  value: PropTypes.oneOf(Object.values(CardOrders)).isRequired,
  onSelect: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default SelectOrderStep;
