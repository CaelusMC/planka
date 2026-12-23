/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import ActionTypes from '../constants/ActionTypes';
import { DashboardScopes } from '../constants/Enums';

export const DEFAULT_TASKS_LIMIT = 10;

const initialState = {
  scope: DashboardScopes.PERSONAL,
  tasksLimit: DEFAULT_TASKS_LIMIT,
  data: null,
  isFetching: false,
  error: null,
};

// eslint-disable-next-line default-param-last
export default (state = initialState, { type, payload }) => {
  switch (type) {
    case ActionTypes.LOGOUT__ACCESS_TOKEN_REVOKE:
      return initialState;
    case ActionTypes.DASHBOARD_FETCH:
      return {
        ...state,
        scope: payload.scope,
        tasksLimit: payload.tasksLimit,
        // The figures of one scope never stand in for those of the other
        data: payload.scope === state.scope ? state.data : null,
        isFetching: true,
      };
    case ActionTypes.DASHBOARD_FETCH__SUCCESS:
      return {
        ...state,
        data: payload.dashboard,
        isFetching: false,
        error: null,
      };
    case ActionTypes.DASHBOARD_FETCH__FAILURE:
      // What was loaded before stays, marked as out of date by the error
      return {
        ...state,
        isFetching: false,
        error: payload.error,
      };
    default:
      return state;
  }
};
