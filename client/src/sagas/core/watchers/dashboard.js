/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import { all, debounce, takeLatest } from 'redux-saga/effects';

import services from '../services';
import ActionTypes from '../../../constants/ActionTypes';
import EntryActionTypes from '../../../constants/EntryActionTypes';

const REFRESH_DELAY = 1000;

// Changes of what the user may see. Those reach every client by themselves, unlike
// changes of the cards, which the server announces separately.
const INVALIDATING_ACTION_TYPES = [
  EntryActionTypes.DASHBOARD_INVALIDATE_HANDLE,
  ActionTypes.SOCKET_RECONNECT_HANDLE,
  ActionTypes.USER_UPDATE_HANDLE,
  ActionTypes.PROJECT_CREATE_HANDLE,
  ActionTypes.PROJECT_UPDATE_HANDLE,
  ActionTypes.PROJECT_DELETE_HANDLE,
  ActionTypes.PROJECT_MANAGER_CREATE_HANDLE,
  ActionTypes.PROJECT_MANAGER_DELETE_HANDLE,
  ActionTypes.BOARD_CREATE_HANDLE,
  ActionTypes.BOARD_UPDATE_HANDLE,
  ActionTypes.BOARD_DELETE_HANDLE,
  ActionTypes.BOARD_MEMBERSHIP_CREATE_HANDLE,
  ActionTypes.BOARD_MEMBERSHIP_DELETE_HANDLE,
];

export default function* dashboardWatchers() {
  yield all([
    takeLatest(EntryActionTypes.DASHBOARD_FETCH, ({ payload: { options } }) =>
      services.fetchDashboard(options),
    ),
    debounce(REFRESH_DELAY, INVALIDATING_ACTION_TYPES, () => services.refreshDashboard()),
  ]);
}
