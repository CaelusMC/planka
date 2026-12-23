/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import { call, delay, join, put, select, spawn, take } from 'redux-saga/effects';

import selectors from '../../selectors';
import actions from '../../actions';
import entryActions from '../../entry-actions';
import { getAccessToken } from '../../utils/access-token-storage';
import ErrorCodes from '../../constants/ErrorCodes';

const UNAVAILABLE_RETRY_DELAY = 10 * 1000;

let lastRequestTask;

function* queueRequest(method, ...args) {
  if (lastRequestTask) {
    try {
      yield join(lastRequestTask);
    } catch {
      /* empty */
    }
  }

  const accessToken = yield select(selectors.selectAccessToken);

  let isUnavailable = false;

  while (true) {
    try {
      const result = yield call(method, ...args, {
        Authorization: `Bearer ${accessToken}`,
      });

      if (isUnavailable) {
        yield put(actions.changeAccessAvailability(false));
      }

      return result;
    } catch (error) {
      if (error.code === ErrorCodes.UNAUTHORIZED) {
        yield put(entryActions.logout(false));
        yield take();
      }

      // Turned away before anything was done, so it is safe to ask again, and the
      // queue behind it keeps its order just as it does without a connection.
      // Somebody who is logging out does not wait for it.
      if (error.code !== ErrorCodes.SERVICE_UNAVAILABLE || !getAccessToken()) {
        if (isUnavailable) {
          yield put(actions.changeAccessAvailability(false));
        }

        throw error;
      }
    }

    if (!isUnavailable) {
      isUnavailable = true;
      yield put(actions.changeAccessAvailability(true));
    }

    yield delay(UNAVAILABLE_RETRY_DELAY);
  }
}

export default function* request(method, ...args) {
  lastRequestTask = yield spawn(queueRequest, method, ...args);

  return yield join(lastRequestTask);
}
