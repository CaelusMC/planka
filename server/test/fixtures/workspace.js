/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const bcrypt = require('bcrypt');
const request = require('supertest');

// Accounts, projects and boards made through the API, the way a browser would,
// and removed afterwards

const createWorkspace = async () => {
  const suffix = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const { signature } = await sails.hooks.terms.getPayload();
  const userIds = [];

  const { isInitialized } = await InternalConfig.qm.getOneMain();
  await InternalConfig.updateOne(InternalConfig.MAIN_ID).set({ isInitialized: true });

  const projects = [];

  const send = (method, url, user, data) => {
    const result = request(sails.hooks.http.app)[method](`/api${url}`);

    if (user) {
      result.set('Authorization', `Bearer ${user.accessToken}`);
    }

    return result.send(data);
  };

  const call = async (method, url, user, data) => {
    const response = await send(method, url, user, data);

    if (response.status !== 200) {
      throw new Error(`${method} ${url}: ${response.status} ${JSON.stringify(response.body)}`);
    }

    return response.body;
  };

  const createUser = async (role) => {
    const name = `user${userIds.length}`;

    const user = await User.qm.createOne({
      role,
      name,
      email: `${name}-${suffix}@test.test`,
      password: await bcrypt.hash('password', 4),
      termsSignature: signature,
    });

    userIds.push(user.id);

    const { item: accessToken } = await call('post', '/access-tokens', null, {
      emailOrUsername: user.email,
      password: 'password',
    });

    return { id: user.id, accessToken };
  };

  const createProject = async (user, name) => {
    const { item: project } = await call('post', '/projects', user, { name, type: 'private' });
    projects.push({ user, id: project.id });

    return project;
  };

  const createBoard = async (user, projectId, name) => {
    const { item: board } = await call('post', `/projects/${projectId}/boards`, user, {
      name,
      position: 65536,
    });

    const lists = {};
    // eslint-disable-next-line no-restricted-syntax
    for (const type of ['active', 'closed']) {
      // eslint-disable-next-line no-await-in-loop
      ({ item: lists[type] } = await call('post', `/boards/${board.id}/lists`, user, {
        type,
        name: type,
        position: 65536,
      }));
    }

    const { included } = await call('get', `/boards/${board.id}`, user);
    ['archive', 'trash'].forEach((type) => {
      lists[type] = included.lists.find((list) => list.type === type);
    });

    return { ...board, lists };
  };

  const createCard = async (user, list, values, memberUserIds = []) => {
    const { item: card } = await call('post', `/lists/${list.id}/cards`, user, {
      type: 'project',
      name: 'Card',
      position: 65536,
      ...values,
    });

    // eslint-disable-next-line no-restricted-syntax
    for (const userId of memberUserIds) {
      // eslint-disable-next-line no-await-in-loop
      await call('post', `/cards/${card.id}/card-memberships`, user, { userId });
    }

    return card;
  };

  const addMember = (user, boardId, userId, role = 'editor') =>
    call('post', `/boards/${boardId}/board-memberships`, user, { userId, role });

  const destroy = async () => {
    // eslint-disable-next-line no-restricted-syntax
    for (const { user, id } of projects) {
      // eslint-disable-next-line no-await-in-loop
      const boards = await Board.qm.getByProjectId(id);
      // eslint-disable-next-line no-restricted-syntax
      for (const board of boards) {
        // eslint-disable-next-line no-await-in-loop
        await send('delete', `/boards/${board.id}`, user);
      }
      // eslint-disable-next-line no-await-in-loop
      await send('delete', `/projects/${id}`, user);
    }

    await Session.destroy({ userId: userIds });
    await User.destroy({ id: userIds });
    await InternalConfig.updateOne(InternalConfig.MAIN_ID).set({ isInitialized });
  };

  return { send, call, createUser, createProject, createBoard, createCard, addMember, destroy };
};

module.exports = createWorkspace;
