/*!
 * Copyright (c) 2026 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Button, Icon, Menu } from 'semantic-ui-react';
import { Popup } from '../../../lib/custom-ui';

import selectors from '../../../selectors';
import entryActions from '../../../entry-actions';
import { useTheme } from '../../../hooks';
import { ThemePreferences } from '../../../utils/theme';
import { UserRoles } from '../../../constants/Enums';

import styles from './UserActionsStep.module.scss';

const THEME_LABELS = {
  [ThemePreferences.LIGHT]: 'common.lightTheme',
  [ThemePreferences.DARK]: 'common.darkTheme',
  [ThemePreferences.SYSTEM]: 'common.systemTheme',
};

const UserActionsStep = React.memo(({ onClose }) => {
  const isLogouting = useSelector(selectors.selectIsLogouting);

  const customerPanelUrl = useSelector(
    (state) => selectors.selectBootstrap(state).customerPanelUrl,
  );

  const withAdministration = useSelector(
    (state) => selectors.selectCurrentUser(state).role === UserRoles.ADMIN,
  );

  const dispatch = useDispatch();
  const [t] = useTranslation();

  const [, themePreference, setThemePreference] = useTheme();

  const handleThemeClick = useCallback(
    ({ currentTarget: { value } }) => {
      setThemePreference(value);
    },
    [setThemePreference],
  );

  const handleSettingsClick = useCallback(() => {
    dispatch(entryActions.openUserSettingsModal());
    onClose();
  }, [onClose, dispatch]);

  const handleAdministrationClick = useCallback(() => {
    dispatch(entryActions.openAdministrationModal());
    onClose();
  }, [onClose, dispatch]);

  const handleKeyboardShortcutsClick = useCallback(() => {
    dispatch(entryActions.openKeyboardShortcutsModal());
    onClose();
  }, [onClose, dispatch]);

  const handleAboutClick = useCallback(() => {
    dispatch(entryActions.openAboutModal());
    onClose();
  }, [onClose, dispatch]);

  const handleLogoutClick = useCallback(() => {
    dispatch(entryActions.logout());
  }, [dispatch]);

  let logoutMenuItemProps;
  if (isLogouting) {
    logoutMenuItemProps = {
      as: Button,
      fluid: true,
      basic: true,
      loading: true,
      disabled: true,
    };
  }

  return (
    <>
      <Popup.Header>
        {t('common.userActions', {
          context: 'title',
        })}
      </Popup.Header>
      <Popup.Content>
        <div className={styles.themes}>
          {Object.values(ThemePreferences).map((preference) => (
            <button
              key={preference}
              type="button"
              value={preference}
              aria-pressed={preference === themePreference}
              className={classNames(
                styles.theme,
                preference === themePreference && styles.themeActive,
              )}
              onClick={handleThemeClick}
            >
              {t(THEME_LABELS[preference])}
            </button>
          ))}
        </div>
        <Menu secondary vertical className={styles.menu}>
          <Menu.Item className={styles.menuItem} onClick={handleSettingsClick}>
            <Icon name="user circle" className={styles.menuItemIcon} />
            {t('common.settings', {
              context: 'title',
            })}
          </Menu.Item>
          {withAdministration && (
            <>
              <Menu.Item className={styles.menuItem} onClick={handleAdministrationClick}>
                <Icon name="setting" className={styles.menuItemIcon} />
                {t('common.administration', {
                  context: 'title',
                })}
              </Menu.Item>
              {customerPanelUrl && (
                <Menu.Item
                  href={customerPanelUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={styles.menuItem}
                >
                  <Icon name="shield alternate" className={styles.menuItemIcon} />
                  {t('common.customerPanel', {
                    context: 'title',
                  })}
                </Menu.Item>
              )}
            </>
          )}
          <Menu.Item className={styles.menuItem} onClick={handleKeyboardShortcutsClick}>
            <Icon name="keyboard" className={styles.menuItemIcon} />
            {t('common.keyboardShortcuts')}
          </Menu.Item>
          <Menu.Item className={styles.menuItem} onClick={handleAboutClick}>
            <Icon name="info circle" className={styles.menuItemIcon} />
            {t('common.aboutApp', {
              context: 'title',
            })}
          </Menu.Item>
          <Menu.Item
            href={
              withAdministration
                ? 'https://planka.app/trial?ref=app-menu'
                : 'https://planka.app/pro?ref=app-menu'
            }
            target="_blank"
            rel="noopener noreferrer"
            className={styles.proMenuItem}
          >
            <Icon name="gem" className={styles.proMenuItemIcon} />
            {withAdministration
              ? t('common.upgradeTeamToPro', { context: 'title' })
              : t('common.discoverPlankaPro', { context: 'title' })}
          </Menu.Item>
          <hr className={styles.divider} />
          <Menu.Item
            {...logoutMenuItemProps} // eslint-disable-line react/jsx-props-no-spreading
            className={styles.menuItem}
            onClick={handleLogoutClick}
          >
            <Icon name="log out" className={styles.menuItemIcon} />
            {t('action.logOut', {
              context: 'title',
            })}
          </Menu.Item>
        </Menu>
      </Popup.Content>
    </>
  );
});

UserActionsStep.propTypes = {
  onClose: PropTypes.func.isRequired,
};

export default UserActionsStep;
