/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { shallowEqual, useDispatch, useSelector } from 'react-redux';
import { Icon } from 'semantic-ui-react';

import selectors from '../../../selectors';
import entryActions from '../../../entry-actions';
import { startStopwatch, stopStopwatch } from '../../../utils/stopwatch';
import { isListArchiveOrTrash } from '../../../utils/record-helpers';
import { BoardMembershipRoles, BoardViews } from '../../../constants/Enums';
import TaskList from './TaskList';
import DueDateChip from '../DueDateChip';
import PriorityChip from '../PriorityChip';
import StopwatchChip from '../StopwatchChip';
import TimeAgo from '../../common/TimeAgo';
import UserAvatar from '../../users/UserAvatar';
import LabelChip from '../../labels/LabelChip';
import CustomFieldValueChip from '../../custom-field-values/CustomFieldValueChip';

import styles from './ProjectContent.module.scss';

const ProjectContent = React.memo(({ cardId }) => {
  const selectCardById = useMemo(() => selectors.makeSelectCardById(), []);
  const selectListById = useMemo(() => selectors.makeSelectListById(), []);
  const selectUserIdsByCardId = useMemo(() => selectors.makeSelectUserIdsByCardId(), []);
  const selectLabelIdsByCardId = useMemo(() => selectors.makeSelectLabelIdsByCardId(), []);

  const selectShownOnFrontOfCardTaskListIdsByCardId = useMemo(
    () => selectors.makeSelectShownOnFrontOfCardTaskListIdsByCardId(),
    [],
  );

  const selectAttachmentsTotalByCardId = useMemo(
    () => selectors.makeSelectAttachmentsTotalByCardId(),
    [],
  );

  const selectShownOnFrontOfCardCustomFieldValueIdsByCardId = useMemo(
    () => selectors.makeSelectShownOnFrontOfCardCustomFieldValueIdsByCardId(),
    [],
  );

  const selectNotificationsTotalByCardId = useMemo(
    () => selectors.makeSelectNotificationsTotalByCardId(),
    [],
  );

  const selectAttachmentById = useMemo(() => selectors.makeSelectAttachmentById(), []);

  const card = useSelector((state) => selectCardById(state, cardId));
  const list = useSelector((state) => selectListById(state, card.listId));
  const userIds = useSelector((state) => selectUserIdsByCardId(state, cardId));
  const labelIds = useSelector((state) => selectLabelIdsByCardId(state, cardId));

  const taskListIds = useSelector((state) =>
    selectShownOnFrontOfCardTaskListIdsByCardId(state, cardId),
  );

  const attachmentsTotal = useSelector((state) => selectAttachmentsTotalByCardId(state, cardId));

  const customFieldValueIds = useSelector((state) =>
    selectShownOnFrontOfCardCustomFieldValueIdsByCardId(state, cardId),
  );

  const notificationsTotal = useSelector((state) =>
    selectNotificationsTotalByCardId(state, cardId),
  );

  const coverUrl = useSelector((state) => {
    const attachment = selectAttachmentById(state, card.coverAttachmentId);
    return attachment && attachment.data.thumbnailUrls.outside360;
  });

  const { listName, withCreator, withAge } = useSelector((state) => {
    const board = selectors.selectCurrentBoard(state);

    return {
      listName: list.name && (board.view === BoardViews.KANBAN ? null : list.name),
      withCreator: board.alwaysDisplayCardCreator,
      withAge: board.displayCardAges,
    };
  }, shallowEqual);

  const canEditStopwatch = useSelector((state) => {
    if (isListArchiveOrTrash(list)) {
      return false;
    }

    const boardMembership = selectors.selectCurrentUserMembershipForCurrentBoard(state);
    return !!boardMembership && boardMembership.role === BoardMembershipRoles.EDITOR;
  });

  const dispatch = useDispatch();

  const handleToggleStopwatchClick = useCallback(
    (event) => {
      event.stopPropagation();

      dispatch(
        entryActions.updateCard(cardId, {
          stopwatch: card.stopwatch.startedAt
            ? stopStopwatch(card.stopwatch)
            : startStopwatch(card.stopwatch),
        }),
      );
    },
    [cardId, card.stopwatch, dispatch],
  );

  const hasInformation =
    card.priority ||
    card.description ||
    card.dueDate ||
    card.stopwatch ||
    card.commentsTotal > 0 ||
    withAge ||
    attachmentsTotal > 0 ||
    notificationsTotal > 0 ||
    listName;

  const usersNode =
    userIds.length > 0 || withCreator ? (
      <span className={styles.users}>
        {withCreator && (
          <>
            <span className={styles.user}>
              <UserAvatar withCreatorIndicator id={card.creatorUserId} size="tiny" />
            </span>
            {userIds.length > 0 && <span className={styles.creatorDivider} />}
          </>
        )}
        {userIds.map((userId) => (
          <span key={userId} className={styles.user}>
            <UserAvatar id={userId} size="tiny" />
          </span>
        ))}
      </span>
    ) : null;

  return (
    <div className={styles.wrapper}>
      {coverUrl && (
        <div className={styles.coverWrapper}>
          <img src={coverUrl} alt="" className={styles.cover} />
        </div>
      )}
      <div className={classNames(styles.name, card.isClosed && styles.nameClosed)}>{card.name}</div>
      {labelIds.length > 0 && (
        <span className={styles.labels}>
          {labelIds.map((labelId) => (
            <span key={labelId} className={styles.attachment}>
              <LabelChip id={labelId} size="tiny" />
            </span>
          ))}
        </span>
      )}
      {customFieldValueIds.length > 0 && (
        <span className={styles.labels}>
          {customFieldValueIds.map((customFieldValueId) => (
            <span key={customFieldValueId} className={styles.attachment}>
              <CustomFieldValueChip id={customFieldValueId} size="tiny" />
            </span>
          ))}
        </span>
      )}
      {taskListIds.map((taskListId) => (
        <TaskList key={taskListId} id={taskListId} />
      ))}
      {(hasInformation || usersNode) && (
        <div className={styles.footer}>
          {hasInformation && (
            <span className={styles.information}>
              {notificationsTotal > 0 && (
                <span className={classNames(styles.attachment, styles.notification)}>
                  {notificationsTotal}
                </span>
              )}
              {card.priority && (
                <span className={styles.attachment}>
                  <PriorityChip value={card.priority} size="tiny" />
                </span>
              )}
              {card.dueDate && (
                <span className={styles.attachment}>
                  <DueDateChip
                    value={card.dueDate}
                    size="tiny"
                    isCompleted={card.isDueCompleted}
                    withStatus={!card.isClosed}
                  />
                </span>
              )}
              {card.stopwatch && (
                <span className={styles.attachment}>
                  <StopwatchChip
                    value={card.stopwatch}
                    as="span"
                    size="tiny"
                    onClick={canEditStopwatch ? handleToggleStopwatchClick : undefined}
                  />
                </span>
              )}
              {listName && (
                <span className={styles.attachment}>
                  <span className={styles.attachmentContent}>
                    <Icon name="columns" />
                    {listName}
                  </span>
                </span>
              )}
              {card.description && (
                <span className={styles.attachment}>
                  <span className={styles.attachmentContent}>
                    <Icon name="align left" />
                  </span>
                </span>
              )}
              {attachmentsTotal > 0 && (
                <span className={styles.attachment}>
                  <span className={styles.attachmentContent}>
                    <Icon name="attach" />
                    {attachmentsTotal}
                  </span>
                </span>
              )}
              {card.commentsTotal > 0 && (
                <span className={styles.attachment}>
                  <span className={styles.attachmentContent}>
                    <Icon name="comment outline" />
                    {card.commentsTotal}
                  </span>
                </span>
              )}
              {withAge && card.createdAt && (
                <span className={styles.attachment}>
                  <span className={styles.attachmentContent}>
                    <Icon name="history" />
                    <TimeAgo date={card.createdAt} />
                  </span>
                </span>
              )}
            </span>
          )}
          {usersNode}
        </div>
      )}
    </div>
  );
});

ProjectContent.propTypes = {
  cardId: PropTypes.string.isRequired,
};

export default ProjectContent;
