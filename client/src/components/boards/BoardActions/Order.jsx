/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React from 'react';
import classNames from 'classnames';
import { useTranslation } from 'react-i18next';
import { Icon } from 'semantic-ui-react';
import { usePopup } from '../../../lib/popup';

import { useBoardOrder } from '../../../hooks';
import { CardOrders } from '../../../utils/card-orders';
import SelectOrderStep, { LABEL_BY_ORDER } from './SelectOrderStep';

import styles from './Order.module.scss';

const Order = React.memo(() => {
  const [order, setOrder] = useBoardOrder();
  const [t] = useTranslation();

  const SelectOrderPopup = usePopup(SelectOrderStep);
  const isSorted = order !== CardOrders.POSITION;

  return (
    <SelectOrderPopup value={order} onSelect={setOrder}>
      <button
        type="button"
        title={t('common.sortCards', { context: 'title' })}
        className={classNames(styles.button, isSorted && styles.buttonActive)}
      >
        <Icon fitted name="sort" />
        {isSorted ? t(LABEL_BY_ORDER[order]) : t('action.sortCards')}
      </button>
    </SelectOrderPopup>
  );
});

export default Order;
