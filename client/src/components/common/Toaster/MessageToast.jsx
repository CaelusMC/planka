/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import React from 'react';
import PropTypes from 'prop-types';
import { useTranslation } from 'react-i18next';
import { Icon, Message } from 'semantic-ui-react';

const MessageToast = React.memo(({ messageKey, isPositive }) => {
  const [t] = useTranslation();

  return (
    <Message visible positive={isPositive} negative={!isPositive} size="tiny">
      <Icon name={isPositive ? 'check' : 'warning sign'} />
      {t(messageKey)}
    </Message>
  );
});

MessageToast.propTypes = {
  messageKey: PropTypes.string.isRequired,
  isPositive: PropTypes.bool,
};

MessageToast.defaultProps = {
  isPositive: false,
};

export default MessageToast;
