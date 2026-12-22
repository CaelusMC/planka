/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from 'semantic-ui-react';

import selectors from '../../../selectors';
import entryActions from '../../../entry-actions';
import Paths from '../../../constants/Paths';
import ProjectTile from '../ProjectTile';
import UserAvatar from '../../users/UserAvatar';
import BoardLink from './BoardLink';

import styles from './ProjectCard.module.scss';

const MAX_BOARDS = 4;
const MAX_MANAGERS = 4;

const ProjectCard = React.memo(({ id, withTypeIndicator }) => {
  const selectProjectById = useMemo(() => selectors.makeSelectProjectById(), []);
  const selectBoardIdsByProjectId = useMemo(() => selectors.makeSelectBoardIdsByProjectId(), []);
  const selectProjectManagerById = useMemo(() => selectors.makeSelectProjectManagerById(), []);

  const selectManagerUserIdsByProjectId = useMemo(
    () => selectors.makeSelectManagerUserIdsByProjectId(),
    [],
  );

  const selectNotificationsTotalByProjectId = useMemo(
    () => selectors.makeSelectNotificationsTotalByProjectId(),
    [],
  );

  const project = useSelector((state) => selectProjectById(state, id));
  const boardIds = useSelector((state) => selectBoardIdsByProjectId(state, id));
  const managerUserIds = useSelector((state) => selectManagerUserIdsByProjectId(state, id));
  const notificationsTotal = useSelector((state) => selectNotificationsTotalByProjectId(state, id));

  const ownerProjectManager = useSelector(
    (state) =>
      project.ownerProjectManagerId &&
      selectProjectManagerById(state, project.ownerProjectManagerId),
  );

  const dispatch = useDispatch();
  const [t] = useTranslation();

  const handleToggleFavoriteClick = useCallback(() => {
    dispatch(
      entryActions.updateProject(project.id, {
        isFavorite: !project.isFavorite,
      }),
    );
  }, [project, dispatch]);

  const favoriteLabel = t(
    project.isFavorite ? 'action.removeFromFavorites' : 'action.addToFavorites',
  );

  return (
    <article className={classNames(styles.wrapper, project.isHidden && styles.wrapperHidden)}>
      <div className={styles.header}>
        <ProjectTile id={id} size="large" />
        <h3 className={styles.title}>
          {/* Stretched over the card in CSS, with the other controls above it */}
          <Link
            to={
              boardIds.length > 0
                ? Paths.BOARDS.replace(':id', boardIds[0])
                : Paths.PROJECTS.replace(':id', id)
            }
            className={styles.link}
          >
            {project.name}
          </Link>
        </h3>
        {notificationsTotal > 0 && (
          <span className={styles.notifications}>{notificationsTotal}</span>
        )}
        {!project.isHidden && (
          <button
            type="button"
            title={favoriteLabel}
            aria-label={favoriteLabel}
            aria-pressed={project.isFavorite}
            className={classNames(
              styles.favoriteButton,
              project.isFavorite && styles.favoriteButtonActive,
            )}
            onClick={handleToggleFavoriteClick}
          >
            <Icon fitted name={project.isFavorite ? 'star' : 'star outline'} />
          </button>
        )}
      </div>
      {project.description && <p className={styles.description}>{project.description}</p>}
      {boardIds.length > 0 && (
        <div className={styles.boards}>
          {boardIds.slice(0, MAX_BOARDS).map((boardId) => (
            <BoardLink key={boardId} id={boardId} />
          ))}
          {boardIds.length > MAX_BOARDS && (
            <span className={styles.moreBoards}>+{boardIds.length - MAX_BOARDS}</span>
          )}
        </div>
      )}
      <div className={styles.footer}>
        {withTypeIndicator && !ownerProjectManager && (
          <Icon fitted name="group" title={t('common.shared')} className={styles.typeIcon} />
        )}
        <span className={styles.managers}>
          {managerUserIds.slice(0, MAX_MANAGERS).map((userId) => (
            <UserAvatar key={userId} id={userId} size="tiny" className={styles.manager} />
          ))}
          {managerUserIds.length > MAX_MANAGERS && (
            <span className={styles.moreManagers}>+{managerUserIds.length - MAX_MANAGERS}</span>
          )}
        </span>
        <span title={t('common.boards')} className={styles.boardsTotal}>
          <Icon fitted name="columns" />
          {boardIds.length}
        </span>
      </div>
    </article>
  );
});

ProjectCard.propTypes = {
  id: PropTypes.string.isRequired,
  withTypeIndicator: PropTypes.bool,
};

ProjectCard.defaultProps = {
  withTypeIndicator: false,
};

export default ProjectCard;
