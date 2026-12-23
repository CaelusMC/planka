/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import reducer from './dashboard';
import actions from '../actions/dashboard';

const DATA = { scope: 'personal', counts: { open: 3 } };

describe('dashboard reducer', () => {
  const loaded = [
    actions.fetchDashboard('personal', 10),
    actions.fetchDashboard.success(DATA),
  ].reduce(reducer, undefined);

  test('keeps the figures while they are being refreshed', () => {
    expect(reducer(loaded, actions.fetchDashboard('personal', 10)).data).toBe(DATA);
  });

  test('keeps the figures, and the error, when a refresh fails', () => {
    const state = reducer(loaded, actions.fetchDashboard.failure({ code: 'E_UNKNOWN' }));

    expect(state.data).toBe(DATA);
    expect(state.error).toEqual({ code: 'E_UNKNOWN' });
  });

  test('has no figures, rather than zeros, when the first load fails', () => {
    const state = [
      actions.fetchDashboard('personal', 10),
      actions.fetchDashboard.failure({ code: 'E_UNKNOWN' }),
    ].reduce(reducer, undefined);

    expect(state.data).toBeNull();
    expect(state.isFetching).toBe(false);
  });

  test('drops the figures of the other scope', () => {
    expect(reducer(loaded, actions.fetchDashboard('overview', 10)).data).toBeNull();
  });
});
