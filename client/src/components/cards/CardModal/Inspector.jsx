/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Checkbox, Icon } from 'semantic-ui-react';
import { Tooltip } from '../../../lib/custom-ui';

import selectors from '../../../selectors';
import entryActions from '../../../entry-actions';
import { usePopupInClosableContext } from '../../../hooks';
import { startStopwatch, stopStopwatch } from '../../../utils/stopwatch';
import { BoardMembershipRoles, CardTypes, ListTypes } from '../../../constants/Enums';
import CreationDetailsStep from './CreationDetailsStep';
import MoreActionsStep from './MoreActionsStep';
import DueDateChip from '../DueDateChip';
import PriorityChip from '../PriorityChip';
import StopwatchChip from '../StopwatchChip';
import EditDueDateStep from '../EditDueDateStep';
import EditPriorityStep from '../EditPriorityStep';
import EditStopwatchStep from '../EditStopwatchStep';
import ConfirmationStep from '../../common/ConfirmationStep';
import UserAvatar from '../../users/UserAvatar';
import BoardMembershipsStep from '../../board-memberships/BoardMembershipsStep';
import LabelChip from '../../labels/LabelChip';
import LabelsStep from '../../labels/LabelsStep';
import ListsStep from '../../lists/ListsStep';
import AddTaskListStep from '../../task-lists/AddTaskListStep';
import AddAttachmentStep from '../../attachments/AddAttachmentStep';
import AddCustomFieldGroupStep from '../../custom-field-groups/AddCustomFieldGroupStep';

import styles from './Inspector.module.scss';

const Action = React.forwardRef(({ icon, children, className, ...props }, ref) => (
  // eslint-disable-next-line react/jsx-props-no-spreading
  <button {...props} ref={ref} type="button" className={classNames(styles.action, className)}>
    <Icon fitted name={icon} className={styles.actionIcon} />
    <span className={styles.actionText}>{children}</span>
  </button>
));

Action.propTypes = {
  icon: PropTypes.string.isRequired,
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
};

Action.defaultProps = {
  className: undefined,
};

// Everything known about the card, and everything that can be done to it, in one column.
// A property without a value collapses into the row that adds one.
const Inspector = React.memo(({ className }) => {
  const selectListById = useMemo(() => selectors.makeSelectListById(), []);
  const selectPrevListById = useMemo(() => selectors.makeSelectListById(), []);

  const card = useSelector(selectors.selectCurrentCard);
  const board = useSelector(selectors.selectCurrentBoard);
  const userIds = useSelector(selectors.selectUserIdsForCurrentCard);
  const labelIds = useSelector(selectors.selectLabelIdsForCurrentCard);
  const isJoined = useSelector(selectors.selectIsCurrentUserInCurrentCard);
  const boardMembership = useSelector(selectors.selectCurrentUserMembershipForCurrentBoard);

  const list = useSelector((state) => selectListById(state, card.listId));

  // TODO: check availability?
  const prevList = useSelector(
    (state) => card.prevListId && selectPrevListById(state, card.prevListId),
  );

  const isInArchiveList = list.type === ListTypes.ARCHIVE;
  const isInTrashList = list.type === ListTypes.TRASH;
  const isPutAway = isInArchiveList || isInTrashList;

  const isMember = !!boardMembership;
  const isEditor = isMember && boardMembership.role === BoardMembershipRoles.EDITOR;
  // A card that was put away can be moved, restored or deleted, but not changed
  const canEdit = isEditor && !isPutAway;

  const isProject = card.type === CardTypes.PROJECT;

  const dispatch = useDispatch();
  const [t] = useTranslation();

  const handleListSelect = useCallback(
    (listId) => {
      dispatch(entryActions.moveCurrentCard(listId));
    },
    [dispatch],
  );

  const handleDueCompletionChange = useCallback(() => {
    dispatch(
      entryActions.updateCurrentCard({
        isDueCompleted: !card.isDueCompleted,
      }),
    );
  }, [card.isDueCompleted, dispatch]);

  const handleToggleStopwatchClick = useCallback(() => {
    dispatch(
      entryActions.updateCurrentCard({
        stopwatch: card.stopwatch.startedAt
          ? stopStopwatch(card.stopwatch)
          : startStopwatch(card.stopwatch),
      }),
    );
  }, [card.stopwatch, dispatch]);

  const handleRestoreClick = useCallback(() => {
    dispatch(entryActions.moveCurrentCard(card.prevListId, undefined, true));
  }, [card.prevListId, dispatch]);

  const handleArchiveConfirm = useCallback(() => {
    dispatch(entryActions.moveCurrentCardToArchive());
  }, [dispatch]);

  const handleDeleteConfirm = useCallback(() => {
    if (isInTrashList) {
      dispatch(entryActions.deleteCurrentCard());
    } else {
      dispatch(entryActions.moveCurrentCardToTrash());
    }
  }, [isInTrashList, dispatch]);

  const handleUserSelect = useCallback(
    (userId) => {
      dispatch(entryActions.addUserToCurrentCard(userId));
    },
    [dispatch],
  );

  const handleUserDeselect = useCallback(
    (userId) => {
      dispatch(entryActions.removeUserFromCurrentCard(userId));
    },
    [dispatch],
  );

  const handleLabelSelect = useCallback(
    (labelId) => {
      dispatch(entryActions.addLabelToCurrentCard(labelId));
    },
    [dispatch],
  );

  const handleLabelDeselect = useCallback(
    (labelId) => {
      dispatch(entryActions.removeLabelFromCurrentCard(labelId));
    },
    [dispatch],
  );

  const handleCustomFieldGroupCreate = useCallback(
    (data) => {
      dispatch(entryActions.createCustomFieldGroupInCurrentCard(data));
    },
    [dispatch],
  );

  const handleToggleJointClick = useCallback(() => {
    if (isJoined) {
      dispatch(entryActions.removeCurrentUserFromCurrentCard());
    } else {
      dispatch(entryActions.addCurrentUserToCurrentCard());
    }
  }, [isJoined, dispatch]);

  const handleToggleSubscriptionClick = useCallback(() => {
    dispatch(
      entryActions.updateCurrentCard({
        isSubscribed: !card.isSubscribed,
      }),
    );
  }, [card.isSubscribed, dispatch]);

  const CreationDetailsPopup = usePopupInClosableContext(CreationDetailsStep);
  const BoardMembershipsPopup = usePopupInClosableContext(BoardMembershipsStep);
  const LabelsPopup = usePopupInClosableContext(LabelsStep);
  const ListsPopup = usePopupInClosableContext(ListsStep);
  const EditDueDatePopup = usePopupInClosableContext(EditDueDateStep);
  const EditPriorityPopup = usePopupInClosableContext(EditPriorityStep);
  const EditStopwatchPopup = usePopupInClosableContext(EditStopwatchStep);
  const AddTaskListPopup = usePopupInClosableContext(AddTaskListStep);
  const AddAttachmentPopup = usePopupInClosableContext(AddAttachmentStep);
  const AddCustomFieldGroupPopup = usePopupInClosableContext(AddCustomFieldGroupStep);
  const MoreActionsPopup = usePopupInClosableContext(MoreActionsStep);
  const ConfirmationPopup = usePopupInClosableContext(ConfirmationStep);

  const renderAddRow = (title) => (
    <button type="button" className={styles.addRow}>
      {title}
      <Icon fitted name="plus" className={styles.addRowIcon} />
    </button>
  );

  const renderAddButton = (title) => (
    <Tooltip content={title}>
      <button type="button" aria-label={title} className={styles.addButton}>
        <Icon fitted name="plus" />
      </button>
    </Tooltip>
  );

  const listName = list.name || t(`common.${list.type}`);

  const membersPopupProps = {
    currentUserIds: userIds,
    onUserSelect: handleUserSelect,
    onUserDeselect: handleUserDeselect,
  };

  const labelsPopupProps = {
    currentIds: labelIds,
    cardId: card.id,
    onSelect: handleLabelSelect,
    onDeselect: handleLabelDeselect,
  };

  const dueDateNode = card.dueDate && (
    <DueDateChip
      withStatusIcon
      value={card.dueDate}
      size="small"
      isCompleted={card.isDueCompleted}
      withStatus={!card.isClosed}
    />
  );

  /* eslint-disable react/jsx-props-no-spreading */
  return (
    <aside className={classNames(styles.wrapper, className)}>
      <div className={styles.sticky}>
        <div className={styles.group}>
          <div className={styles.property}>
            <div className={styles.propertyHeader}>{t('common.list')}</div>
            {isEditor ? (
              <ListsPopup currentId={list.id} onSelect={handleListSelect}>
                <button
                  type="button"
                  title={t('common.selectList')}
                  className={classNames(styles.list, styles.listSelectable)}
                >
                  <span className={styles.listName}>{listName}</span>
                  <Icon fitted name="angle down" className={styles.listIcon} />
                </button>
              </ListsPopup>
            ) : (
              <span className={styles.list}>
                <span className={styles.listName}>{listName}</span>
              </span>
            )}
          </div>
          {board.alwaysDisplayCardCreator && (
            <div className={styles.property}>
              <div className={styles.propertyHeader}>
                {t('common.creator', {
                  context: 'title',
                })}
              </div>
              <div className={styles.propertyValue}>
                <CreationDetailsPopup userId={card.creatorUserId}>
                  <UserAvatar withCreatorIndicator id={card.creatorUserId} size="small" />
                </CreationDetailsPopup>
              </div>
            </div>
          )}
          {userIds.length > 0 && (
            <div className={styles.property}>
              <div className={styles.propertyHeader}>
                {t('common.members')}
                {canEdit && (
                  <BoardMembershipsPopup {...membersPopupProps}>
                    {renderAddButton(t('action.addMember'))}
                  </BoardMembershipsPopup>
                )}
              </div>
              <div className={styles.propertyValue}>
                {userIds.map((userId) =>
                  canEdit ? (
                    <BoardMembershipsPopup key={userId} {...membersPopupProps}>
                      <UserAvatar id={userId} size="small" />
                    </BoardMembershipsPopup>
                  ) : (
                    <UserAvatar key={userId} id={userId} size="small" />
                  ),
                )}
              </div>
            </div>
          )}
          {userIds.length === 0 && canEdit && (
            <BoardMembershipsPopup {...membersPopupProps}>
              {renderAddRow(t('common.members'))}
            </BoardMembershipsPopup>
          )}
          {labelIds.length > 0 && (
            <div className={styles.property}>
              <div className={styles.propertyHeader}>
                {t('common.labels')}
                {canEdit && (
                  <LabelsPopup {...labelsPopupProps}>
                    {renderAddButton(t('action.addLabel'))}
                  </LabelsPopup>
                )}
              </div>
              <div className={styles.propertyValue}>
                {labelIds.map((labelId) =>
                  canEdit ? (
                    <LabelsPopup key={labelId} {...labelsPopupProps}>
                      <LabelChip id={labelId} size="small" />
                    </LabelsPopup>
                  ) : (
                    <LabelChip key={labelId} id={labelId} size="small" />
                  ),
                )}
              </div>
            </div>
          )}
          {labelIds.length === 0 && canEdit && (
            <LabelsPopup {...labelsPopupProps}>{renderAddRow(t('common.labels'))}</LabelsPopup>
          )}
          {card.priority && (
            <div className={styles.property}>
              <div className={styles.propertyHeader}>{t('common.priority')}</div>
              <div className={styles.propertyValue}>
                {canEdit ? (
                  <EditPriorityPopup cardId={card.id}>
                    <button type="button" className={styles.valueButton}>
                      <PriorityChip value={card.priority} />
                    </button>
                  </EditPriorityPopup>
                ) : (
                  <PriorityChip value={card.priority} />
                )}
              </div>
            </div>
          )}
          {!card.priority && canEdit && (
            <EditPriorityPopup cardId={card.id}>
              {renderAddRow(t('common.priority'))}
            </EditPriorityPopup>
          )}
          {isProject && card.dueDate && (
            <div className={styles.property}>
              <div className={styles.propertyHeader}>
                {t('common.dueDate', {
                  context: 'title',
                })}
              </div>
              <div className={styles.propertyValue}>
                {canEdit && !card.isClosed && (
                  <Checkbox checked={card.isDueCompleted} onChange={handleDueCompletionChange} />
                )}
                {canEdit ? (
                  <EditDueDatePopup cardId={card.id}>{dueDateNode}</EditDueDatePopup>
                ) : (
                  dueDateNode
                )}
              </div>
            </div>
          )}
          {isProject && !card.dueDate && canEdit && (
            <EditDueDatePopup cardId={card.id}>
              {renderAddRow(
                t('common.dueDate', {
                  context: 'title',
                }),
              )}
            </EditDueDatePopup>
          )}
          {isProject && card.stopwatch && (
            <div className={styles.property}>
              <div className={styles.propertyHeader}>
                {t('common.stopwatch', {
                  context: 'title',
                })}
              </div>
              <div className={styles.propertyValue}>
                {canEdit ? (
                  <>
                    <EditStopwatchPopup cardId={card.id}>
                      <StopwatchChip value={card.stopwatch} size="small" />
                    </EditStopwatchPopup>
                    <Tooltip content={t(card.stopwatch.startedAt ? 'action.stop' : 'action.start')}>
                      <button
                        type="button"
                        aria-label={t(card.stopwatch.startedAt ? 'action.stop' : 'action.start')}
                        className={styles.addButton}
                        onClick={handleToggleStopwatchClick}
                      >
                        <Icon fitted name={card.stopwatch.startedAt ? 'pause' : 'play'} />
                      </button>
                    </Tooltip>
                  </>
                ) : (
                  <StopwatchChip value={card.stopwatch} size="small" />
                )}
              </div>
            </div>
          )}
          {isProject && !card.stopwatch && canEdit && (
            <EditStopwatchPopup cardId={card.id}>
              {renderAddRow(
                t('common.stopwatch', {
                  context: 'title',
                }),
              )}
            </EditStopwatchPopup>
          )}
        </div>
        {canEdit && (
          <div className={styles.group}>
            <div className={styles.groupTitle}>{t('action.addToCard')}</div>
            {isProject && (
              <AddTaskListPopup>
                <Action icon="check square outline">
                  {t('common.taskList', {
                    context: 'title',
                  })}
                </Action>
              </AddTaskListPopup>
            )}
            <AddAttachmentPopup>
              <Action icon="attach">{t('common.attachment')}</Action>
            </AddAttachmentPopup>
            <AddCustomFieldGroupPopup onCreate={handleCustomFieldGroupCreate}>
              <Action icon="sticky note outline">
                {t('common.customField', {
                  context: 'title',
                })}
              </Action>
            </AddCustomFieldGroupPopup>
          </div>
        )}
        {isMember && (
          <div className={styles.group}>
            <div className={styles.groupTitle}>{t('common.actions')}</div>
            {canEdit && (
              <Action
                icon={isJoined ? 'flag outline' : 'flag checkered'}
                onClick={handleToggleJointClick}
              >
                {isJoined ? t('action.leave') : t('action.join')}
              </Action>
            )}
            <Action
              icon={board.isSubscribed || card.isSubscribed ? 'bell slash outline' : 'bell outline'}
              disabled={board.isSubscribed}
              onClick={handleToggleSubscriptionClick}
            >
              {board.isSubscribed && t('common.boardSubscribed')}
              {!board.isSubscribed &&
                (card.isSubscribed ? t('action.unsubscribe') : t('action.subscribe'))}
            </Action>
            {isEditor && isPutAway && (
              <Action icon="undo alternate" disabled={!prevList} onClick={handleRestoreClick}>
                {prevList
                  ? t('action.restoreToList', {
                      list: prevList.name || t(`common.${prevList.type}`),
                    })
                  : t('common.selectListToRestoreThisCard')}
              </Action>
            )}
            {isEditor && (
              <MoreActionsPopup>
                <Action icon="ellipsis horizontal">{t('common.moreActions')}</Action>
              </MoreActionsPopup>
            )}
            {isEditor && !isInArchiveList && (
              <ConfirmationPopup
                title="common.archiveCard"
                content="common.areYouSureYouWantToArchiveThisCard"
                buttonContent="action.archiveCard"
                onConfirm={handleArchiveConfirm}
              >
                <Action icon="folder open outline">{t('action.archive')}</Action>
              </ConfirmationPopup>
            )}
            {isEditor && (
              <ConfirmationPopup
                title={isInTrashList ? 'common.deleteCardForever' : 'common.deleteCard'}
                content={
                  isInTrashList
                    ? 'common.areYouSureYouWantToDeleteThisCardForever'
                    : 'common.areYouSureYouWantToDeleteThisCard'
                }
                buttonContent={isInTrashList ? 'action.deleteCardForever' : 'action.deleteCard'}
                onConfirm={handleDeleteConfirm}
              >
                <Action icon="trash alternate outline" className={styles.actionDanger}>
                  {isInTrashList
                    ? t('action.deleteForever', {
                        context: 'title',
                      })
                    : t('action.delete')}
                </Action>
              </ConfirmationPopup>
            )}
          </div>
        )}
      </div>
    </aside>
  );
  /* eslint-enable react/jsx-props-no-spreading */
});

Inspector.propTypes = {
  className: PropTypes.string,
};

Inspector.defaultProps = {
  className: undefined,
};

export default Inspector;
