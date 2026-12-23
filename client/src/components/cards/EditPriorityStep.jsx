/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React, { useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';

import selectors from '../../selectors';
import entryActions from '../../entry-actions';
import { NO_PRIORITY } from '../../constants/CardPriorities';
import PrioritiesStep from './PrioritiesStep';

const EditPriorityStep = React.memo(({ cardId, onBack, onClose }) => {
  const selectCardById = useMemo(() => selectors.makeSelectCardById(), []);

  const currentValue =
    useSelector((state) => selectCardById(state, cardId).priority) || NO_PRIORITY;

  const dispatch = useDispatch();

  const handleSelect = useCallback(
    (value) => {
      if (value !== currentValue) {
        dispatch(
          entryActions.updateCard(cardId, {
            priority: value === NO_PRIORITY ? null : value,
          }),
        );
      }

      onClose();
    },
    [cardId, currentValue, dispatch, onClose],
  );

  return <PrioritiesStep currentValues={[currentValue]} onSelect={handleSelect} onBack={onBack} />;
});

EditPriorityStep.propTypes = {
  cardId: PropTypes.string.isRequired,
  onBack: PropTypes.func,
  onClose: PropTypes.func.isRequired,
};

EditPriorityStep.defaultProps = {
  onBack: undefined,
};

export default EditPriorityStep;
