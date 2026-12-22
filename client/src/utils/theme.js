/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

export const ThemePreferences = {
  LIGHT: 'light',
  DARK: 'dark',
  SYSTEM: 'system',
};

// Also read by the inline script in index.html, which paints the right theme before React loads.
const STORAGE_KEY = 'theme';

const darkSchemeQuery = window.matchMedia('(prefers-color-scheme: dark)');
const listeners = new Set();

const readPreference = () => {
  try {
    const preference = localStorage.getItem(STORAGE_KEY);
    return Object.values(ThemePreferences).includes(preference)
      ? preference
      : ThemePreferences.SYSTEM;
  } catch {
    return ThemePreferences.SYSTEM;
  }
};

let preference = readPreference();

const resolveTheme = () => {
  if (preference !== ThemePreferences.SYSTEM) {
    return preference;
  }

  return darkSchemeQuery.matches ? ThemePreferences.DARK : ThemePreferences.LIGHT;
};

const paint = () => {
  document.documentElement.dataset.theme = resolveTheme();
  listeners.forEach((listener) => listener());
};

// The whole page crossfades at once. Without this every element would run its own color
// transition, at its own speed, and the switch would look like a stain spreading.
const apply = () => {
  if (resolveTheme() === document.documentElement.dataset.theme) {
    paint();
    return;
  }

  const { classList } = document.documentElement;
  classList.add('theme-switching');

  const finish = () => {
    classList.remove('theme-switching');
  };

  if (document.startViewTransition && document.visibilityState === 'visible') {
    document.startViewTransition(paint).finished.finally(finish);
  } else {
    paint();
    requestAnimationFrame(() => requestAnimationFrame(finish));
  }
};

darkSchemeQuery.addEventListener('change', apply);

window.addEventListener('storage', ({ key }) => {
  if (key === STORAGE_KEY) {
    preference = readPreference();
    apply();
  }
});

export const getThemePreference = () => preference;

export const getTheme = resolveTheme;

export const setThemePreference = (nextPreference) => {
  preference = nextPreference;

  try {
    localStorage.setItem(STORAGE_KEY, nextPreference);
  } catch {
    /* Storage can be unavailable; the theme still applies for this visit */
  }

  apply();
};

export const subscribeToTheme = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
