/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import EntryActionTypes from '../constants/EntryActionTypes';

const fetchDashboard = (options) => ({
  type: EntryActionTypes.DASHBOARD_FETCH,
  payload: {
    options,
  },
});

const handleDashboardInvalidate = () => ({
  type: EntryActionTypes.DASHBOARD_INVALIDATE_HANDLE,
  payload: {},
});

export default {
  fetchDashboard,
  handleDashboardInvalidate,
};
