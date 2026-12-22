/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useSelector } from 'react-redux';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon } from 'semantic-ui-react';

import selectors from '../../../selectors';
import Paths from '../../../constants/Paths';
import Boards from '../../boards/Boards';
import ProjectTile from '../../projects/ProjectTile';
import BoardLink from './BoardLink';

import styles from './ProjectItem.module.scss';

const ProjectItem = React.memo(({ id }) => {
  const selectProjectById = useMemo(() => selectors.makeSelectProjectById(), []);
  const selectBoardIdsByProjectId = useMemo(() => selectors.makeSelectBoardIdsByProjectId(), []);

  const selectNotificationsTotalByProjectId = useMemo(
    () => selectors.makeSelectNotificationsTotalByProjectId(),
    [],
  );

  const project = useSelector((state) => selectProjectById(state, id));
  const boardIds = useSelector((state) => selectBoardIdsByProjectId(state, id));
  const notificationsTotal = useSelector((state) => selectNotificationsTotalByProjectId(state, id));
  const isCurrent = useSelector((state) => selectors.selectPath(state).projectId === id);

  const [t] = useTranslation();
  const [isExpanded, setIsExpanded] = useState(isCurrent);

  const handleToggleClick = useCallback(() => {
    setIsExpanded((prevIsExpanded) => !prevIsExpanded);
  }, []);

  useEffect(() => {
    setIsExpanded(isCurrent);
  }, [isCurrent]);

  if (!project || (project.isHidden && !isCurrent)) {
    return null;
  }

  return (
    <div>
      <div className={classNames(styles.row, isCurrent && styles.rowCurrent)}>
        <Link
          to={
            boardIds.length > 0
              ? Paths.BOARDS.replace(':id', boardIds[0])
              : Paths.PROJECTS.replace(':id', id)
          }
          title={project.name}
          className={styles.link}
        >
          <ProjectTile id={id} />
          <span className={styles.name}>{project.name}</span>
          {notificationsTotal > 0 && !isExpanded && (
            <span className={styles.notifications}>{notificationsTotal}</span>
          )}
        </Link>
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-label={t(isExpanded ? 'action.hideBoards' : 'action.showBoards')}
          className={styles.toggle}
          onClick={handleToggleClick}
        >
          <Icon
            fitted
            name="angle right"
            className={classNames(styles.toggleIcon, isExpanded && styles.toggleIconExpanded)}
          />
        </button>
      </div>
      {isExpanded && (
        <div className={styles.boards}>
          {isCurrent ? (
            <Boards />
          ) : (
            boardIds.map((boardId) => <BoardLink key={boardId} id={boardId} />)
          )}
        </div>
      )}
    </div>
  );
});

ProjectItem.propTypes = {
  id: PropTypes.string.isRequired,
};

export default ProjectItem;
