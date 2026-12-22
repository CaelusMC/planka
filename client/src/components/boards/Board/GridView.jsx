/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useState } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import { shallowEqual, useSelector } from 'react-redux';
import { useInView } from 'react-intersection-observer';
import { useTranslation } from 'react-i18next';
import { Button, Icon, Loader } from 'semantic-ui-react';
import { useWindowWidth } from '../../../lib/hooks';
import { Masonry, Tooltip } from '../../../lib/custom-ui';

import selectors from '../../../selectors';
import { useSidebar } from '../../../hooks';
import { BoardMembershipRoles } from '../../../constants/Enums';
import Card from '../../cards/Card';
import AddCard from '../../cards/AddCard';

import styles from './GridView.module.scss';

// In step with the layout tokens in styles/tokens.scss
const SIDEBAR_WIDTH = 248;
const PADDING = 20;
const MIN_COLUMN_WIDTH = 270;

const GridView = React.memo(
  ({ cardIds, isCardsFetching, isAllCardsFetched, onCardsFetch, onCardCreate, onCardPaste }) => {
    const clipboard = useSelector(selectors.selectClipboard);

    const { canAddCard, canPasteCard } = useSelector((state) => {
      const boardMembership = selectors.selectCurrentUserMembershipForCurrentBoard(state);
      const isEditor = !!boardMembership && boardMembership.role === BoardMembershipRoles.EDITOR;

      return {
        canAddCard: isEditor,
        canPasteCard: isEditor,
      };
    }, shallowEqual);

    const [t] = useTranslation();
    const [isAddCardOpened, setIsAddCardOpened] = useState(false);
    const windowWidth = useWindowWidth();
    const { isOpen: isSidebarOpen, isOverlay: isSidebarOverlay } = useSidebar();

    const [inViewRef] = useInView({
      threshold: 1,
      onChange: (inView) => {
        if (inView && onCardsFetch) {
          onCardsFetch();
        }
      },
    });

    const handleAddCardClick = useCallback(() => {
      setIsAddCardOpened(true);
    }, []);

    const handleAddCardClose = useCallback(() => {
      setIsAddCardOpened(false);
    }, []);

    const contentWidth =
      windowWidth - (isSidebarOpen && !isSidebarOverlay ? SIDEBAR_WIDTH : 0) - 2 * PADDING;

    const columns = Math.max(1, Math.floor(contentWidth / MIN_COLUMN_WIDTH));

    return (
      <div className={styles.wrapper}>
        <Masonry columns={columns} spacing={12}>
          {canAddCard &&
            (onCardCreate && isAddCardOpened ? (
              <div className={styles.card}>
                <AddCard onCreate={onCardCreate} onClose={handleAddCardClose} />
              </div>
            ) : (
              <div>
                <div className={styles.addCardButtonWrapper}>
                  <Button
                    type="button"
                    disabled={!onCardCreate}
                    className={styles.addCardButton}
                    onClick={handleAddCardClick}
                  >
                    <Icon fitted name="plus" />
                    {onCardCreate ? t('action.addCard') : t('common.atLeastOneListMustBePresent')}
                  </Button>
                  {onCardPaste && clipboard && canPasteCard && (
                    <Tooltip content={t('action.paste')}>
                      <Button
                        type="button"
                        disabled={!onCardCreate}
                        className={classNames(styles.addCardButton, styles.paste)}
                        onClick={onCardPaste}
                      >
                        <Icon fitted name="paste" />
                      </Button>
                    </Tooltip>
                  )}
                </div>
              </div>
            ))}
          {cardIds.map((cardId) => (
            <div key={cardId} className={styles.card}>
              <Card id={cardId} />
            </div>
          ))}
        </Masonry>
        {isCardsFetching !== undefined && isAllCardsFetched !== undefined && (
          <div className={styles.loaderWrapper}>
            {isCardsFetching ? (
              <Loader active inline="centered" size="small" />
            ) : (
              !isAllCardsFetched && <div ref={inViewRef} />
            )}
          </div>
        )}
      </div>
    );
  },
);

GridView.propTypes = {
  cardIds: PropTypes.array.isRequired, // eslint-disable-line react/forbid-prop-types
  isCardsFetching: PropTypes.bool,
  isAllCardsFetched: PropTypes.bool,
  onCardsFetch: PropTypes.func,
  onCardCreate: PropTypes.func,
  onCardPaste: PropTypes.func,
};

GridView.defaultProps = {
  isCardsFetching: undefined,
  isAllCardsFetched: undefined,
  onCardsFetch: undefined,
  onCardCreate: undefined,
  onCardPaste: undefined,
};

export default GridView;
