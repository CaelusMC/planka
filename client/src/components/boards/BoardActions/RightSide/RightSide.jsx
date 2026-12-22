/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from 'semantic-ui-react';
import { Tooltip } from '../../../../lib/custom-ui';
import { usePopup } from '../../../../lib/popup';

import ActionsStep from './ActionsStep';

import styles from './RightSide.module.scss';

const RightSide = React.memo(() => {
  const [t] = useTranslation();

  const ActionsPopup = usePopup(ActionsStep);

  return (
    <ActionsPopup>
      <Tooltip content={t('common.openBoardActions')}>
        <button type="button" aria-label={t('common.openBoardActions')} className={styles.button}>
          <Icon fitted name="ellipsis horizontal" />
        </button>
      </Tooltip>
    </ActionsPopup>
  );
});

export default RightSide;
