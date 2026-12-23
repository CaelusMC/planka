/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import ActionTypes from '../constants/ActionTypes';

const fetchDashboard = (scope, tasksLimit) => ({
  type: ActionTypes.DASHBOARD_FETCH,
  payload: {
    scope,
    tasksLimit,
  },
});

fetchDashboard.success = (dashboard) => ({
  type: ActionTypes.DASHBOARD_FETCH__SUCCESS,
  payload: {
    dashboard,
  },
});

fetchDashboard.failure = (error) => ({
  type: ActionTypes.DASHBOARD_FETCH__FAILURE,
  payload: {
    error,
  },
});

export default {
  fetchDashboard,
};
