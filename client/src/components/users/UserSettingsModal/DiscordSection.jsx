/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Button, Divider, Header } from 'semantic-ui-react';

import selectors from '../../../selectors';
import entryActions from '../../../entry-actions';
import DiscordIcon from '../../common/DiscordIcon';

import styles from './DiscordSection.module.scss';

const DiscordSection = React.memo(() => {
  const { isDiscordAuthEnabled } = useSelector(selectors.selectBootstrap);
  const user = useSelector(selectors.selectCurrentUser);

  const dispatch = useDispatch();
  const [t] = useTranslation();
  const [isLinking, setIsLinking] = useState(false);

  const handleLinkClick = useCallback(() => {
    setIsLinking(true);
    dispatch(entryActions.linkDiscordAccount());
  }, [dispatch]);

  if (!isDiscordAuthEnabled) {
    return null;
  }

  return (
    <>
      <Divider horizontal section>
        <Header as="h4">Discord</Header>
      </Divider>
      {user.discordId ? (
        <div className={styles.account}>
          <DiscordIcon className={styles.icon} />
          <div className={styles.content}>
            <div className={styles.name}>{user.discordDisplayName || user.discordUsername}</div>
            <div className={styles.description}>
              {t('common.discordAccountLinked', { username: user.discordUsername })}
            </div>
          </div>
        </div>
      ) : (
        <>
          <p className={styles.description}>{t('common.linkDiscordAccountDescription')}</p>
          <Button
            type="button"
            loading={isLinking}
            disabled={isLinking}
            className={styles.button}
            onClick={handleLinkClick}
          >
            <DiscordIcon className={styles.buttonIcon} />
            {t('action.linkDiscordAccount')}
          </Button>
        </>
      )}
    </>
  );
});

export default DiscordSection;
