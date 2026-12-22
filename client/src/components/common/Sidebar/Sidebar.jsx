/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useEffect, useMemo } from 'react';
import classNames from 'classnames';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from 'semantic-ui-react';
import { Tooltip } from '../../../lib/custom-ui';

import selectors from '../../../selectors';
import entryActions from '../../../entry-actions';
import { useSidebar } from '../../../hooks';
import { isUserAdminOrProjectOwner } from '../../../utils/record-helpers';
import Paths from '../../../constants/Paths';
import PromoBanner from '../PromoBanner/PromoBanner';
import ProjectItem from './ProjectItem';
import logo from '../../../assets/images/logo.png';

import styles from './Sidebar.module.scss';

const DEFAULT_NAME = 'Caelus Studios';

const Sidebar = React.memo(() => {
  const { projectId: currentProjectId, boardId: currentBoardId } = useSelector(
    selectors.selectPath,
  );

  const name = useSelector((state) => selectors.selectBootstrap(state).instanceName);
  const projectIds = useSelector(selectors.selectProjectIdsForCurrentUser);
  const favoriteProjectIds = useSelector(selectors.selectFavoriteProjectIdsForCurrentUser);
  const isFavoritesEnabled = useSelector(selectors.selectIsFavoritesEnabled);

  const canAddProject = useSelector((state) =>
    isUserAdminOrProjectOwner(selectors.selectCurrentUser(state)),
  );

  const { isOpen, isOverlay, closeOverlay } = useSidebar();

  const dispatch = useDispatch();
  const [t] = useTranslation();

  const otherProjectIds = useMemo(
    () => projectIds.filter((projectId) => !favoriteProjectIds.includes(projectId)),
    [projectIds, favoriteProjectIds],
  );

  // A collapsed section still shows where the user is.
  const visibleFavoriteProjectIds = isFavoritesEnabled
    ? favoriteProjectIds
    : favoriteProjectIds.filter((projectId) => projectId === currentProjectId);

  const handleToggleFavoritesClick = useCallback(() => {
    dispatch(entryActions.toggleFavorites(!isFavoritesEnabled));
  }, [isFavoritesEnabled, dispatch]);

  const handleAddProjectClick = useCallback(() => {
    dispatch(entryActions.openAddProjectModal());
    closeOverlay();
  }, [closeOverlay, dispatch]);

  useEffect(() => {
    closeOverlay();
  }, [currentProjectId, currentBoardId, closeOverlay]);

  useEffect(() => {
    document.documentElement.dataset.sidebar = isOpen && !isOverlay ? 'open' : 'closed';
  }, [isOpen, isOverlay]);

  useEffect(() => {
    if (!isOpen || !isOverlay) {
      return undefined;
    }

    const handleKeyDown = ({ key }) => {
      if (key === 'Escape') {
        closeOverlay();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isOverlay, closeOverlay]);

  return (
    <>
      {isOverlay && (
        <div
          aria-hidden
          className={classNames(styles.scrim, isOpen && styles.scrimVisible)}
          onClick={closeOverlay}
        />
      )}
      <aside
        className={classNames(
          styles.wrapper,
          isOverlay && styles.wrapperOverlay,
          !isOpen && styles.wrapperClosed,
        )}
      >
        <Link to={Paths.ROOT} className={styles.brand}>
          <img src={logo} alt="" className={styles.brandLogo} />
          <span className={styles.brandName}>{name || DEFAULT_NAME}</span>
        </Link>
        <nav className={styles.content}>
          <Link
            to={Paths.ROOT}
            aria-current={currentProjectId === undefined ? 'page' : undefined}
            className={classNames(
              styles.homeLink,
              currentProjectId === undefined && styles.homeLinkActive,
            )}
          >
            <Icon name="home" className={styles.homeLinkIcon} />
            {t('common.home')}
          </Link>
          {favoriteProjectIds.length > 0 && (
            <section className={styles.section}>
              <button
                type="button"
                aria-expanded={isFavoritesEnabled}
                className={classNames(styles.sectionHeader, styles.sectionHeaderToggle)}
                onClick={handleToggleFavoritesClick}
              >
                {t('common.favorites')}
                <Icon
                  name="angle down"
                  className={classNames(
                    styles.sectionToggleIcon,
                    !isFavoritesEnabled && styles.sectionToggleIconCollapsed,
                  )}
                />
              </button>
              {visibleFavoriteProjectIds.map((projectId) => (
                <ProjectItem key={projectId} id={projectId} />
              ))}
            </section>
          )}
          {(otherProjectIds.length > 0 || canAddProject) && (
            <section className={styles.section}>
              <div className={styles.sectionHeader}>
                {t('common.projects')}
                {canAddProject && (
                  <Tooltip content={t('action.createProject')}>
                    <button
                      type="button"
                      aria-label={t('action.createProject')}
                      className={styles.sectionAction}
                      onClick={handleAddProjectClick}
                    >
                      <Icon fitted name="plus" />
                    </button>
                  </Tooltip>
                )}
              </div>
              {otherProjectIds.map((projectId) => (
                <ProjectItem key={projectId} id={projectId} />
              ))}
            </section>
          )}
        </nav>
        <PromoBanner />
      </aside>
    </>
  );
});

export default Sidebar;
