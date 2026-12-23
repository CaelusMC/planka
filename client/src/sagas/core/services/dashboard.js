/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import { call, put, select } from 'redux-saga/effects';

import request from '../request';
import selectors from '../../../selectors';
import actions from '../../../actions';
import api from '../../../api';
import { DashboardScopes } from '../../../constants/Enums';
import ErrorCodes from '../../../constants/ErrorCodes';

export function* fetchDashboard(options) {
  const { scope, tasksLimit } = {
    ...(yield select(selectors.selectDashboard)),
    ...options,
  };

  yield put(actions.fetchDashboard(scope, tasksLimit));

  let dashboard;
  try {
    ({ item: dashboard } = yield call(request, api.getDashboard, {
      scope,
      tasksLimit,
      subscribe: true,
    }));
  } catch (error) {
    // The right to the overview was withdrawn in the meantime
    if (error.code === ErrorCodes.FORBIDDEN && scope !== DashboardScopes.PERSONAL) {
      yield call(fetchDashboard, { scope: DashboardScopes.PERSONAL });
      return;
    }

    yield put(actions.fetchDashboard.failure(error));
    return;
  }

  yield put(actions.fetchDashboard.success(dashboard));
}

export function* refreshDashboard() {
  const { projectId } = yield select(selectors.selectPath);

  // Only the homepage shows it, and that one asks for it when it opens
  if (projectId === undefined) {
    yield call(fetchDashboard);
  }
}

export default {
  fetchDashboard,
  refreshDashboard,
};
