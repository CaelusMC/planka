/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useEffect, useState } from 'react';
import classNames from 'classnames';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Icon } from 'semantic-ui-react';
import { Tooltip } from '../../../lib/custom-ui';
import { closePopup, usePopup } from '../../../lib/popup';

import selectors from '../../../selectors';
import entryActions from '../../../entry-actions';
import { useSidebar, useTheme } from '../../../hooks';
import { ThemePreferences } from '../../../utils/theme';
import { BoardMembershipRoles, BoardViews, UserRoles } from '../../../constants/Enums';
import GlobalSearch from '../GlobalSearch';
import ProjectTile from '../../projects/ProjectTile';
import UserAvatar from '../../users/UserAvatar';
import UserActionsStep from '../../users/UserActionsStep';
import NotificationsStep from '../../notifications/NotificationsStep';

import styles from './Header.module.scss';

const POPUP_PROPS = {
  position: 'bottom right',
};

const SEARCH_SHORTCUT = /Mac|iPhone|iPad/.test(navigator.userAgent) ? '⌘K' : 'Ctrl K';

const Header = React.memo(() => {
  const user = useSelector(selectors.selectCurrentUser);
  const project = useSelector(selectors.selectCurrentProject);
  const board = useSelector(selectors.selectCurrentBoard);
  const notificationIds = useSelector(selectors.selectNotificationIdsForCurrentUser);
  const isEditModeEnabled = useSelector(selectors.selectIsEditModeEnabled);
  const isModalOpened = useSelector((state) => !!selectors.selectCurrentModal(state));

  const { withEditModeToggler, canEditProject } = useSelector((state) => {
    if (!project) {
      return {
        withEditModeToggler: false,
        canEditProject: false,
      };
    }

    const isAdminInSharedProject = user.role === UserRoles.ADMIN && !project.ownerProjectManagerId;
    const isManager = selectors.selectIsCurrentUserManagerForCurrentProject(state);

    if (isAdminInSharedProject || isManager) {
      return {
        withEditModeToggler: true,
        canEditProject: isEditModeEnabled,
      };
    }

    if (!board) {
      return {
        withEditModeToggler: false,
        canEditProject: false,
      };
    }

    const boardMembership = selectors.selectCurrentUserMembershipForCurrentBoard(state);
    const isEditor = !!boardMembership && boardMembership.role === BoardMembershipRoles.EDITOR;

    return {
      withEditModeToggler: board.view === BoardViews.KANBAN && isEditor,
      canEditProject: false,
    };
  }, shallowEqual);

  const { isOpen: isSidebarOpen, toggle: toggleSidebar } = useSidebar();
  const [theme, , setThemePreference] = useTheme();

  const dispatch = useDispatch();
  const [t] = useTranslation();
  const [isSearchOpened, setIsSearchOpened] = useState(false);

  const handleToggleEditModeClick = useCallback(() => {
    dispatch(entryActions.toggleEditMode(!isEditModeEnabled));
  }, [isEditModeEnabled, dispatch]);

  const handleProjectSettingsClick = useCallback(() => {
    if (!canEditProject) {
      return;
    }

    dispatch(entryActions.openProjectSettingsModal());
  }, [canEditProject, dispatch]);

  const handleToggleThemeClick = useCallback(() => {
    setThemePreference(
      theme === ThemePreferences.DARK ? ThemePreferences.LIGHT : ThemePreferences.DARK,
    );
  }, [theme, setThemePreference]);

  const handleSearchOpen = useCallback(() => {
    closePopup();
    setIsSearchOpened(true);
  }, []);

  const handleSearchClose = useCallback(() => {
    setIsSearchOpened(false);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) {
        return;
      }

      // Another dialog keeps the keyboard; the Markdown editor in it uses this shortcut for links.
      if (event.key.toLowerCase() === 'k' && !isModalOpened && !event.defaultPrevented) {
        event.preventDefault();
        handleSearchOpen();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpened, handleSearchOpen]);

  const NotificationsPopup = usePopup(NotificationsStep, POPUP_PROPS);
  const UserActionsPopup = usePopup(UserActionsStep, POPUP_PROPS);

  const sidebarLabel = t(isSidebarOpen ? 'action.hideSidebar' : 'action.showSidebar');
  const editModeLabel = t(isEditModeEnabled ? 'action.disableEditMode' : 'action.enableEditMode');

  const themeLabel = t(
    theme === ThemePreferences.DARK ? 'action.switchToLightTheme' : 'action.switchToDarkTheme',
  );

  return (
    <header className={styles.wrapper}>
      <Tooltip content={sidebarLabel}>
        <button
          type="button"
          aria-label={sidebarLabel}
          className={styles.button}
          onClick={toggleSidebar}
        >
          <Icon fitted name="sidebar" />
        </button>
      </Tooltip>
      <div className={styles.location}>
        {project ? (
          <>
            <ProjectTile id={project.id} className={styles.projectTile} />
            <span
              title={project.name}
              className={classNames(styles.projectName, board && styles.projectNameParent)}
            >
              {project.name}
            </span>
            {board && (
              <>
                <span aria-hidden className={styles.separator}>
                  /
                </span>
                <h1 title={board.name} className={styles.boardName}>
                  {board.name}
                </h1>
              </>
            )}
            {canEditProject && (
              <Tooltip content={t('common.openProjectSettings')}>
                <button
                  type="button"
                  aria-label={t('common.openProjectSettings')}
                  className={styles.button}
                  onClick={handleProjectSettingsClick}
                >
                  <Icon fitted name="setting" />
                </button>
              </Tooltip>
            )}
          </>
        ) : (
          <span className={styles.projectName}>{t('common.home')}</span>
        )}
      </div>
      <button
        type="button"
        aria-label={t('common.searchEverywhere')}
        className={styles.searchButton}
        onClick={handleSearchOpen}
      >
        <Icon fitted name="search" />
        <span className={styles.searchButtonText}>{t('common.searchEverywhere')}</span>
        <kbd className={styles.searchButtonShortcut}>{SEARCH_SHORTCUT}</kbd>
      </button>
      <div className={styles.actions}>
        {withEditModeToggler && (
          <Tooltip content={editModeLabel}>
            <button
              type="button"
              aria-label={editModeLabel}
              aria-pressed={isEditModeEnabled}
              className={classNames(styles.button, isEditModeEnabled && styles.buttonActive)}
              onClick={handleToggleEditModeClick}
            >
              <Icon fitted name={isEditModeEnabled ? 'unlock' : 'lock'} />
            </button>
          </Tooltip>
        )}
        <Tooltip content={themeLabel}>
          <button
            type="button"
            aria-label={themeLabel}
            className={classNames(styles.button, styles.themeButton)}
            onClick={handleToggleThemeClick}
          >
            <Icon fitted name={theme === ThemePreferences.DARK ? 'sun outline' : 'moon outline'} />
          </button>
        </Tooltip>
        <NotificationsPopup>
          <Tooltip content={t('common.openNotifications')}>
            <button
              type="button"
              aria-label={t('common.openNotifications')}
              className={styles.button}
            >
              <Icon fitted name="bell" />
              {notificationIds.length > 0 && (
                <span className={styles.notifications}>{notificationIds.length}</span>
              )}
            </button>
          </Tooltip>
        </NotificationsPopup>
        <UserActionsPopup>
          <button type="button" aria-label={user.name} className={styles.userButton}>
            <UserAvatar id={user.id} size="small" />
          </button>
        </UserActionsPopup>
      </div>
      {isSearchOpened && <GlobalSearch onClose={handleSearchClose} />}
    </header>
  );
});

export default Header;
