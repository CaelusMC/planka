/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import { useSyncExternalStore } from 'react';

import { getTheme, getThemePreference, setThemePreference, subscribeToTheme } from '../utils/theme';

export default () => {
  const theme = useSyncExternalStore(subscribeToTheme, getTheme);
  const preference = useSyncExternalStore(subscribeToTheme, getThemePreference);

  return [theme, preference, setThemePreference];
};
