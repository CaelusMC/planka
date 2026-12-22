/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

// A value kept in localStorage and shared by any number of components. Meant for per-device
// interface preferences that have no place in the redux store or on the server.
export default (key, defaultValue) => {
  const listeners = new Set();

  const read = () => {
    try {
      const value = localStorage.getItem(key);
      return value === null ? defaultValue : JSON.parse(value);
    } catch {
      return defaultValue;
    }
  };

  let current = read();

  return {
    get: () => current,
    set: (value) => {
      current = value;

      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        /* Storage can be unavailable; the value still applies for this visit */
      }

      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
};
