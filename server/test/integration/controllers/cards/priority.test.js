/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const { expect } = require('chai');

const createWorkspace = require('../../../fixtures/workspace');

// Requires a PostgreSQL datastore, see `access-tokens/accept-terms.test.js`

describe('Card priority', () => {
  let workspace;
  let owner;
  let viewer;
  let board;
  let otherBoard;

  before(async () => {
    workspace = await createWorkspace();
    owner = await workspace.createUser(User.Roles.PROJECT_OWNER);
    viewer = await workspace.createUser(User.Roles.BOARD_USER);

    const project = await workspace.createProject(owner, 'Priorities');
    board = await workspace.createBoard(owner, project.id, 'Board');
    otherBoard = await workspace.createBoard(owner, project.id, 'Other board');
    await workspace.addMember(owner, board.id, viewer.id, 'viewer');
  });

  after(() => workspace.destroy());

  const getPriority = async (id) =>
    (await workspace.call('get', `/cards/${id}`, owner)).item.priority;

  it('defaults to none, and is set, kept, changed and removed', async () => {
    const card = await workspace.createCard(owner, board.lists.active);
    expect(card.priority).to.equal(null);

    await workspace.call('patch', `/cards/${card.id}`, owner, { priority: 'high' });
    expect(await getPriority(card.id)).to.equal('high');

    await workspace.call('patch', `/cards/${card.id}`, owner, { name: 'Renamed' });
    expect(await getPriority(card.id)).to.equal('high');

    await workspace.call('patch', `/cards/${card.id}`, owner, { priority: 'low' });
    expect(await getPriority(card.id)).to.equal('low');

    await workspace.call('patch', `/cards/${card.id}`, owner, { priority: null });
    expect(await getPriority(card.id)).to.equal(null);
  });

  it('accepts every level on creation', async () => {
    // eslint-disable-next-line no-restricted-syntax
    for (const priority of ['urgent', 'high', 'medium', 'low', null]) {
      // eslint-disable-next-line no-await-in-loop
      const card = await workspace.createCard(owner, board.lists.active, { priority });
      expect(card.priority).to.equal(priority);
    }
  });

  it('rejects other values', async () => {
    const card = await workspace.createCard(owner, board.lists.active);

    // eslint-disable-next-line no-restricted-syntax
    for (const priority of ['critical', 'none', '', 'URGENT']) {
      // eslint-disable-next-line no-await-in-loop
      const response = await workspace.send('patch', `/cards/${card.id}`, owner, { priority });
      expect(response.status, priority).to.equal(400);
    }

    const response = await workspace.send('post', `/lists/${board.lists.active.id}/cards`, owner, {
      type: 'project',
      name: 'Card',
      position: 65536,
      priority: 'critical',
    });
    expect(response.status).to.equal(400);
  });

  it('is refused by the database as well', async () => {
    const card = await workspace.createCard(owner, board.lists.active);

    let error;
    try {
      await sails.sendNativeQuery("UPDATE card SET priority = 'critical' WHERE id = $1", [card.id]);
    } catch (queryError) {
      error = queryError;
    }

    expect(String(error)).to.include('card_priority_check');
  });

  it('cannot be changed by a viewer', async () => {
    const card = await workspace.createCard(owner, board.lists.active);

    const response = await workspace.send('patch', `/cards/${card.id}`, viewer, {
      priority: 'urgent',
    });

    expect(response.status).to.equal(403);
    expect(await getPriority(card.id)).to.equal(null);
  });

  it('is copied by a duplicate and kept by a move', async () => {
    const card = await workspace.createCard(owner, board.lists.active, { priority: 'medium' });

    const { item: duplicate } = await workspace.call('post', `/cards/${card.id}/duplicate`, owner, {
      position: 131072,
    });
    expect(duplicate.priority).to.equal('medium');

    await workspace.call('patch', `/cards/${card.id}`, owner, {
      listId: board.lists.closed.id,
      position: 65536,
    });
    expect(await getPriority(card.id)).to.equal('medium');

    await workspace.call('patch', `/cards/${card.id}`, owner, {
      boardId: otherBoard.id,
      listId: otherBoard.lists.active.id,
      position: 65536,
    });
    expect(await getPriority(card.id)).to.equal('medium');
  });

  it('filters the lists that are paged by the server', async () => {
    const names = {};
    // eslint-disable-next-line no-restricted-syntax
    for (const priority of ['urgent', 'low', null]) {
      // eslint-disable-next-line no-await-in-loop
      const card = await workspace.createCard(owner, board.lists.active, { priority });
      // eslint-disable-next-line no-await-in-loop
      await workspace.call('patch', `/cards/${card.id}`, owner, { listId: board.lists.archive.id });
      names[card.id] = priority;
    }

    const filter = async (priorities) => {
      const { items } = await workspace.call(
        'get',
        `/lists/${board.lists.archive.id}/cards?priorities=${priorities}`,
        owner,
      );
      return items.map(({ id }) => names[id]);
    };

    expect(await filter('urgent')).to.have.members(['urgent']);
    expect(await filter('low,none')).to.have.members(['low', null]);

    const response = await workspace.send(
      'get',
      `/lists/${board.lists.archive.id}/cards?priorities=critical`,
      owner,
    );
    expect(response.status).to.equal(400);
  });
});
