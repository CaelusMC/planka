/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

import { useCallback, useSyncExternalStore } from 'react';

import createPersistedStore from '../utils/create-persisted-store';

// Below this width the sidebar covers the page instead of pushing it.
const overlayQuery = window.matchMedia('(width < 900px)');

const isPinnedStore = createPersistedStore('isSidebarVisible', true);

const listeners = new Set();
let isDrawerOpen = false;

const setDrawerOpen = (value) => {
  isDrawerOpen = value;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener) => {
  listeners.add(listener);
  overlayQuery.addEventListener('change', listener);
  const unsubscribe = isPinnedStore.subscribe(listener);

  return () => {
    listeners.delete(listener);
    overlayQuery.removeEventListener('change', listener);
    unsubscribe();
  };
};

const getIsOverlay = () => overlayQuery.matches;
const getIsOpen = () => (overlayQuery.matches ? isDrawerOpen : isPinnedStore.get());

export default () => {
  const isOpen = useSyncExternalStore(subscribe, getIsOpen);
  const isOverlay = useSyncExternalStore(subscribe, getIsOverlay);

  const toggle = useCallback(() => {
    if (getIsOverlay()) {
      setDrawerOpen(!isDrawerOpen);
    } else {
      isPinnedStore.set(!isPinnedStore.get());
    }
  }, []);

  const closeOverlay = useCallback(() => {
    if (isDrawerOpen) {
      setDrawerOpen(false);
    }
  }, []);

  return { isOpen, isOverlay, toggle, closeOverlay };
};
