/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';

import selectors from '../../../selectors';
import entryActions from '../../../entry-actions';
import { useClosableModal } from '../../../hooks';
import SettingsLayout from '../SettingsLayout';
import UsersPane from './UsersPane';
import SmtpPane from './SmtpPane';
import WebhooksPane from './WebhooksPane';

import styles from './AdministrationModal.module.scss';

const AdministrationModal = React.memo(() => {
  const config = useSelector(selectors.selectConfig);

  const dispatch = useDispatch();
  const [t] = useTranslation();

  const handleClose = useCallback(() => {
    dispatch(entryActions.closeModal());
  }, [dispatch]);

  const [ClosableModal] = useClosableModal();

  const panes = [
    {
      menuItem: t('common.users', {
        context: 'title',
      }),
      render: () => <UsersPane />,
    },
  ];
  if (config.smtpHost !== undefined) {
    panes.push({
      menuItem: t('common.smtp', {
        context: 'title',
      }),
      render: () => <SmtpPane />,
    });
  }
  panes.push({
    menuItem: t('common.webhooks', {
      context: 'title',
    }),
    render: () => <WebhooksPane />,
  });

  return (
    <ClosableModal closeIcon centered={false} className={styles.wrapper} onClose={handleClose}>
      <SettingsLayout title={t('common.administration', { context: 'title' })} panes={panes} />
    </ClosableModal>
  );
});

export default AdministrationModal;
