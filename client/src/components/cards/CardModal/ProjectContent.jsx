/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import keyBy from 'lodash/keyBy';
import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Icon } from 'semantic-ui-react';
import { useDidUpdate } from '../../../lib/hooks';
import { Tooltip } from '../../../lib/custom-ui';

import selectors from '../../../selectors';
import entryActions from '../../../entry-actions';
import { isUsableMarkdownElement } from '../../../utils/element-helpers';
import { mentionMarkupToText, mentionTextToMarkup } from '../../../utils/mentions';
import { clearDraftSnapshot, loadDraftSnapshot } from '../../../utils/description-draft';
import { isListArchiveOrTrash } from '../../../utils/record-helpers';
import { BoardMembershipRoles } from '../../../constants/Enums';
import { ClosableContext } from '../../../contexts';
import NameField from './NameField';
import TaskLists from './TaskLists';
import CustomFieldGroups from './CustomFieldGroups';
import Communication from './Communication';
import Inspector from './Inspector';
import ExpandableMarkdown from '../../common/ExpandableMarkdown';
import EditMarkdown from '../../common/EditMarkdown';
import Attachments from '../../attachments/Attachments';

import styles from './Content.module.scss';

const ProjectContent = React.memo(() => {
  const selectListById = useMemo(() => selectors.makeSelectListById(), []);

  const card = useSelector(selectors.selectCurrentCard);
  const boardMemberships = useSelector(selectors.selectMembershipsForCurrentBoard);
  const attachmentIds = useSelector(selectors.selectAttachmentIdsForCurrentCard);

  const currentUserId = useSelector(selectors.selectCurrentUserId);
  const list = useSelector((state) => selectListById(state, card.listId));

  const canEdit = useSelector((state) => {
    if (isListArchiveOrTrash(list)) {
      return false;
    }

    const boardMembership = selectors.selectCurrentUserMembershipForCurrentBoard(state);
    return !!boardMembership && boardMembership.role === BoardMembershipRoles.EDITOR;
  });

  const dispatch = useDispatch();
  const userByUsername = useMemo(
    () =>
      keyBy(
        boardMemberships.flatMap(({ user }) => (user.username ? user : [])),
        ({ username }) => username.toLowerCase(),
      ),
    [boardMemberships],
  );

  const [t] = useTranslation();
  const [descriptionDraft, setDescriptionDraft] = useState(null);
  const [isEditDescriptionOpened, setIsEditDescriptionOpened] = useState(false);
  const [recoveredDraftConflict, setRecoveredDraftConflict] = useState(false);
  const [, , setIsClosableActive] = useContext(ClosableContext);

  // Pick up a draft that an uncontrolled close (crash, killed tab) left behind.
  // If the description moved on in the meantime, flag it so the chip warns
  // before the user saves over a change they never saw. Mount only — a later
  // description update must not resurrect a draft the user just discarded.
  useEffect(() => {
    const snapshot = loadDraftSnapshot(currentUserId, card.id);

    if (snapshot && snapshot.value !== mentionMarkupToText(card.description || '')) {
      setDescriptionDraft(snapshot.value);

      if (snapshot.baseline && snapshot.baseline !== card.description) {
        setRecoveredDraftConflict(true);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Baseline for that comparison. There is no server-side description hash
  // here, so the description itself travels with the snapshot — both the write
  // and the compare happen in this browser anyway.
  const descriptionDraftSnapshot = useMemo(
    () => ({
      userId: currentUserId,
      cardId: card.id,
      baseline: card.description || undefined,
    }),
    [currentUserId, card.id, card.description],
  );

  const handleNameUpdate = useCallback(
    (name) => {
      dispatch(
        entryActions.updateCurrentCard({
          name,
        }),
      );
    },
    [dispatch],
  );

  const handleDescriptionUpdate = useCallback(
    (description) => {
      dispatch(
        entryActions.updateCurrentCard({
          description: description && mentionTextToMarkup(description, userByUsername),
        }),
      );
    },
    [dispatch, userByUsername],
  );

  const handleEditDescriptionClick = useCallback((event) => {
    if (window.getSelection().toString() || isUsableMarkdownElement(event.target)) {
      return;
    }

    setIsEditDescriptionOpened(true);
  }, []);

  const handleEditDescriptionClose = useCallback(
    (nextDescriptionDraft) => {
      setDescriptionDraft(nextDescriptionDraft);
      setIsEditDescriptionOpened(false);
      // Every normal close drops the crash snapshot, saved or cancelled alike —
      // a leftover snapshot is the signal that the close was not normal.
      clearDraftSnapshot(currentUserId, card.id);

      if (!nextDescriptionDraft) {
        setRecoveredDraftConflict(false);
      }
    },
    [currentUserId, card.id],
  );

  useDidUpdate(() => {
    if (!canEdit) {
      setIsEditDescriptionOpened(false);
    }
  }, [canEdit]);

  useDidUpdate(() => {
    setIsClosableActive(isEditDescriptionOpened);
  }, [isEditDescriptionOpened]);

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        {canEdit ? (
          <NameField defaultValue={card.name} onUpdate={handleNameUpdate} />
        ) : (
          <div className={styles.title}>{card.name}</div>
        )}
      </div>
      <Inspector className={styles.inspector} />
      <div className={styles.content}>
        {(card.description || canEdit) && (
          <div className={styles.contentModule}>
            <div className={styles.moduleHeader}>
              {t('common.description')}
              {canEdit && !isEditDescriptionOpened && descriptionDraft && (
                <span className={styles.draftChip}>
                  {recoveredDraftConflict
                    ? t('common.recoveredDraftDescriptionChanged')
                    : t('common.unsavedChanges')}
                </span>
              )}
            </div>
            {canEdit && (
              <>
                {isEditDescriptionOpened && (
                  <EditMarkdown
                    defaultValue={card.description}
                    draftValue={descriptionDraft}
                    draftSnapshot={descriptionDraftSnapshot}
                    placeholder="common.enterDescription"
                    onUpdate={handleDescriptionUpdate}
                    onClose={handleEditDescriptionClose}
                  />
                )}
                {!isEditDescriptionOpened &&
                  (card.description ? (
                    /* eslint-disable-next-line jsx-a11y/click-events-have-key-events,
                                                    jsx-a11y/no-static-element-interactions */
                    <div className={styles.cursorPointer} onClick={handleEditDescriptionClick}>
                      <Tooltip content={t('action.editDescription', { context: 'title' })}>
                        <button
                          type="button"
                          aria-label={t('action.editDescription', { context: 'title' })}
                          className={styles.editButton}
                        >
                          <Icon fitted name="pencil" />
                        </button>
                      </Tooltip>
                      <ExpandableMarkdown>{card.description}</ExpandableMarkdown>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className={styles.descriptionButton}
                      onClick={handleEditDescriptionClick}
                    >
                      {t('action.addMoreDetailedDescription')}
                    </button>
                  ))}
              </>
            )}
            {!canEdit && <ExpandableMarkdown>{card.description}</ExpandableMarkdown>}
          </div>
        )}
        <CustomFieldGroups />
        <TaskLists />
        {attachmentIds.length > 0 && (
          <div className={styles.contentModule}>
            <div className={styles.moduleHeader}>{t('common.attachments')}</div>
            <Attachments />
          </div>
        )}
        <div className={styles.contentModule}>
          <Communication />
        </div>
      </div>
    </div>
  );
});

export default ProjectContent;
