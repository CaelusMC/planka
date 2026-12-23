/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const { expect } = require('chai');

const createWorkspace = require('../../../fixtures/workspace');

// Requires a PostgreSQL datastore, see `access-tokens/accept-terms.test.js`

const DAY = 24 * 60 * 60 * 1000;

describe('GET /api/dashboard', () => {
  let workspace;
  let owner;
  let member;
  let outsider;
  let project;
  let emptyProject;
  let board;
  let foreignBoard;
  let ids;

  const inDays = (days) => new Date(Date.now() + days * DAY).toISOString();

  const getDashboard = async (user, scope = 'personal') =>
    (await workspace.call('get', `/dashboard?scope=${scope}`, user)).item;

  const getNames = (cards) => cards.map(({ name }) => name);

  before(async () => {
    workspace = await createWorkspace();
    owner = await workspace.createUser(User.Roles.PROJECT_OWNER);
    member = await workspace.createUser(User.Roles.BOARD_USER);
    outsider = await workspace.createUser(User.Roles.PROJECT_OWNER);

    project = await workspace.createProject(owner, 'Main');
    emptyProject = await workspace.createProject(owner, 'Empty');
    board = await workspace.createBoard(owner, project.id, 'Board');
    await workspace.addMember(owner, board.id, member.id);

    const foreignProject = await workspace.createProject(outsider, 'Foreign');
    foreignBoard = await workspace.createBoard(outsider, foreignProject.id, 'Foreign board');
    await workspace.createCard(outsider, foreignBoard.lists.active, {
      name: 'foreign',
      priority: 'urgent',
      dueDate: inDays(-1),
    });

    const { active, closed } = board.lists;
    const both = [owner.id, member.id];

    ids = {};
    const create = async (list, name, values, memberUserIds) => {
      const card = await workspace.createCard(owner, list, { name, ...values }, memberUserIds);
      ids[name] = card.id;
    };

    await create(active, 'urgent late', { priority: 'urgent', dueDate: inDays(-1) }, both);
    await create(active, 'urgent soon', { priority: 'urgent', dueDate: inDays(2) }, [member.id]);
    await create(active, 'high undated', { priority: 'high' }, [member.id]);
    await create(active, 'low late', { priority: 'low', dueDate: inDays(-3) }, [member.id]);
    await create(active, 'plain soon', { dueDate: inDays(1) }, [member.id]);
    await create(active, 'plain far', { dueDate: inDays(8) }, [member.id]);
    await create(active, 'late but ticked', { dueDate: inDays(-2), isDueCompleted: true }, [
      member.id,
    ]);
    await create(active, 'medium unassigned', { priority: 'medium' }, []);
    await create(closed, 'done late', { priority: 'urgent', dueDate: inDays(-5) }, both);
    await create(closed, 'done', {}, [member.id]);

    // eslint-disable-next-line no-restricted-syntax
    for (const type of ['archive', 'trash']) {
      // eslint-disable-next-line no-await-in-loop
      await create(active, type, { priority: 'urgent', dueDate: inDays(-1) }, both);
      // eslint-disable-next-line no-await-in-loop
      await workspace.call('patch', `/cards/${ids[type]}`, owner, {
        listId: board.lists[type].id,
      });
    }
  });

  after(() => workspace.destroy());

  it('counts the own cards, each of them once', async () => {
    const dashboard = await getDashboard(member);

    expect(dashboard.scope).to.equal('personal');
    expect(dashboard.canViewOverview).to.equal(false);
    expect(dashboard.counts).to.deep.equal({ open: 7, completed: 2, overdue: 2, urgent: 2 });
    expect(dashboard.priorityBreakdown).to.deep.equal({
      urgent: 2,
      high: 1,
      medium: 0,
      low: 1,
      none: 3,
    });
    expect(dashboard.projects).to.deep.equal([
      { id: project.id, name: 'Main', total: 9, completed: 2 },
    ]);
    expect(new Date(dashboard.generatedAt).getTime()).to.be.closeTo(Date.now(), 5000);
  });

  it('orders own cards by urgency and then by due date', async () => {
    const { tasks, tasksTotal } = await getDashboard(member);

    expect(getNames(tasks)).to.deep.equal([
      'urgent late',
      'urgent soon',
      'high undated',
      'low late',
      'late but ticked',
      'plain soon',
      'plain far',
    ]);
    expect(tasksTotal).to.equal(7);
    expect(tasks[0]).to.include({
      id: ids['urgent late'],
      isOverdue: true,
      priority: 'urgent',
      boardId: board.id,
      projectName: 'Main',
      listName: 'active',
    });

    const { item: limited } = await workspace.call('get', '/dashboard?tasksLimit=2', member);
    expect(getNames(limited.tasks)).to.deep.equal(['urgent late', 'urgent soon']);
    expect(limited.tasksTotal).to.equal(7);
  });

  it('lists only what is due within the next week', async () => {
    const { upcomingDue } = await getDashboard(member);
    expect(getNames(upcomingDue)).to.deep.equal(['plain soon', 'urgent soon']);
  });

  it('shows the overview of everything within reach, and nothing else', async () => {
    const dashboard = await getDashboard(owner, 'overview');

    expect(dashboard.counts).to.deep.equal({ open: 8, completed: 2, overdue: 2, urgent: 2 });
    expect(dashboard.priorityBreakdown.medium).to.equal(1);
    expect(getNames(dashboard.tasks)).to.deep.equal(['urgent late', 'urgent soon', 'low late']);
    expect(dashboard.projects).to.deep.equal([
      { id: project.id, name: 'Main', total: 10, completed: 2 },
      { id: emptyProject.id, name: 'Empty', total: 0, completed: 0 },
    ]);
    expect(JSON.stringify(dashboard)).to.not.match(/foreign/i);
  });

  it('refuses the overview without the rights for it', async () => {
    const response = await workspace.send('get', '/dashboard?scope=overview', member);
    expect(response.status).to.equal(403);
    expect(response.body).to.not.have.property('item');

    expect((await workspace.send('get', '/dashboard')).status).to.equal(401);
    expect((await workspace.send('get', '/dashboard?scope=all', owner)).status).to.equal(400);
  });

  it('is empty, not broken, without any card', async () => {
    const user = await workspace.createUser(User.Roles.BOARD_USER);
    const dashboard = await getDashboard(user);

    expect(dashboard.counts).to.deep.equal({ open: 0, completed: 0, overdue: 0, urgent: 0 });
    expect(dashboard.projects).to.deep.equal([]);
    expect(dashboard.tasks).to.deep.equal([]);
  });

  it('follows changes of the card and of the access to it', async () => {
    const user = await workspace.createUser(User.Roles.BOARD_USER);
    const membership = await workspace.addMember(owner, board.id, user.id);
    const card = await workspace.createCard(owner, board.lists.active, { name: 'followed' }, [
      user.id,
    ]);

    const update = (values) => workspace.call('patch', `/cards/${card.id}`, owner, values);
    const getCounts = async () => (await getDashboard(user)).counts;

    await update({ priority: 'urgent', dueDate: inDays(-1) });
    expect(await getCounts()).to.deep.equal({ open: 1, completed: 0, overdue: 1, urgent: 1 });

    await update({ listId: board.lists.closed.id, position: 1 });
    expect(await getCounts()).to.deep.equal({ open: 0, completed: 1, overdue: 0, urgent: 0 });

    await update({ listId: board.lists.active.id, position: 1 });
    await workspace.call('delete', `/board-memberships/${membership.item.id}`, owner);
    expect(await getCounts()).to.deep.equal({ open: 0, completed: 0, overdue: 0, urgent: 0 });

    await workspace.call('delete', `/cards/${card.id}`, owner);
  });
});
