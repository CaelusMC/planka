/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import { call, put, select } from 'redux-saga/effects';
import toast from 'react-hot-toast';
import { replace } from '../../../lib/redux-router';

import request from '../request';
import requests from '../requests';
import selectors from '../../../selectors';
import actions from '../../../actions';
import api from '../../../api';
import i18n from '../../../i18n';
import { getDiscordMessageKey, parseDiscordAuthResult } from '../../../utils/discord-auth-result';
import { removeAccessToken } from '../../../utils/access-token-storage';
import { forgetBoardViews } from '../../../utils/board-view-memory';
import { forgetListScrolls } from '../../../utils/list-scroll-memory';
import { removeLoginRedirect, setLoginRedirect } from '../../../utils/login-redirect-storage';
import Paths from '../../../constants/Paths';
import ToastTypes from '../../../constants/ToastTypes';

function* showDiscordAuthMessage(params) {
  yield call(toast, {
    params,
    type: ToastTypes.MESSAGE,
  });
}

// A linking that went through Discord ends in a full page load, and its outcome
// arrives in the address
function* handleDiscordAuthResult() {
  const result = yield call(parseDiscordAuthResult, window.location.search);

  if (!result) {
    return;
  }

  yield put(replace(Paths.ROOT));

  if (result.isLinked) {
    yield call(showDiscordAuthMessage, {
      messageKey: 'common.discordAccountLinkedSuccessfully',
      isPositive: true,
    });
  } else if (result.errorCode) {
    yield call(showDiscordAuthMessage, {
      messageKey: getDiscordMessageKey(result.errorCode),
    });
  }
}

export function* linkDiscordAccount() {
  let url;
  try {
    ({ item: url } = yield call(request, api.linkDiscordAccount));
  } catch {
    yield call(showDiscordAuthMessage, {
      messageKey: getDiscordMessageKey('failed'),
    });

    return;
  }

  window.location.assign(url);
}

export function* initializeCore() {
  const { item: bootstrap } = yield call(request, api.getBootstrap); // TODO: handle error

  yield put(actions.initializeCore.fetchBootstrap(bootstrap));

  const {
    config,
    user,
    board,
    webhooks,
    users,
    projects,
    projectManagers,
    backgroundImages,
    baseCustomFieldGroups,
    boards,
    boardMemberships,
    labels,
    lists,
    cards,
    cardMemberships,
    cardLabels,
    taskLists,
    tasks,
    attachments,
    customFieldGroups,
    customFields,
    customFieldValues,
    notifications,
    notificationServices,
  } = yield call(requests.fetchCore); // TODO: handle error

  yield call(i18n.changeLanguage, user.language);
  yield call(i18n.loadCoreLocale);

  yield put(
    actions.initializeCore(
      config,
      user,
      board,
      webhooks,
      users,
      projects,
      projectManagers,
      backgroundImages,
      baseCustomFieldGroups,
      boards,
      boardMemberships,
      labels,
      lists,
      cards,
      cardMemberships,
      cardLabels,
      taskLists,
      tasks,
      attachments,
      customFieldGroups,
      customFields,
      customFieldValues,
      notifications,
      notificationServices,
    ),
  );

  yield call(handleDiscordAuthResult);
}

export function* changeCoreLanguage(language) {
  yield call(i18n.loadCoreLocale, language);
  yield call(i18n.changeLanguage, language);
}

export function* toggleFavorites(isEnabled) {
  yield put(actions.toggleFavorites(isEnabled));

  const currentUserId = yield select(selectors.selectCurrentUserId);

  try {
    yield call(request, api.updateUser, currentUserId, {
      enableFavoritesByDefault: isEnabled,
    });
  } catch {
    /* empty */
  }
}

export function* toggleEditMode(isEnabled) {
  yield put(actions.toggleEditMode(isEnabled));
}

export function* focusBoardFilter() {
  yield put(actions.focusBoardFilter());
}

export function* updateHomeView(value) {
  yield put(actions.updateHomeView(value));

  const currentUserId = yield select(selectors.selectCurrentUserId);

  try {
    yield call(request, api.updateUser, currentUserId, {
      defaultHomeView: value,
    });
  } catch {
    /* empty */
  }
}

export function* logout(revokeAccessToken) {
  // A session that ended without being asked to — a token that expired or was
  // revoked underneath the user — should drop them back where they were once
  // they sign in again. An explicit sign-out must not, and clears anything
  // remembered before it.
  if (revokeAccessToken) {
    yield call(removeLoginRedirect);
  } else {
    const location = yield select(selectors.selectLocationPath);

    yield call(setLoginRedirect, location);
  }

  yield call(removeAccessToken);
  // Everything this window was holding about the boards it had open. None of it
  // belongs to the next person to sign in here.
  yield call(forgetBoardViews);
  yield call(forgetListScrolls);

  if (revokeAccessToken) {
    yield put(actions.logout.revokeAccessToken());

    try {
      yield call(request, api.deleteCurrentAccessToken);
    } catch {
      /* empty */
    }
  }

  yield put(actions.logout()); // TODO: next url
}

export default {
  initializeCore,
  changeCoreLanguage,
  toggleFavorites,
  toggleEditMode,
  focusBoardFilter,
  updateHomeView,
  linkDiscordAccount,
  logout,
};
