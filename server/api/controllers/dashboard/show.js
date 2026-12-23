/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/**
 * @swagger
 * /dashboard:
 *   get:
 *     summary: Get dashboard
 *     description: Aggregated figures about the cards the current user can see. The overview is available to administrators and project managers.
 *     tags:
 *       - Dashboard
 *     operationId: getDashboard
 *     parameters:
 *       - name: scope
 *         in: query
 *         required: false
 *         description: Own assigned cards, or every card within reach
 *         schema:
 *           type: string
 *           enum: [personal, overview]
 *           default: personal
 *           example: personal
 *       - name: tasksLimit
 *         in: query
 *         required: false
 *         description: Maximum number of cards in `tasks`
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *           example: 10
 *       - name: subscribe
 *         in: query
 *         required: false
 *         description: Whether to be told when the figures change (only for socket connections)
 *         schema:
 *           type: boolean
 *           example: true
 *     responses:
 *       200:
 *         description: Dashboard retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required:
 *                 - scope
 *                 - canViewOverview
 *                 - generatedAt
 *                 - counts
 *                 - projects
 *                 - priorityBreakdown
 *                 - tasks
 *                 - tasksTotal
 *                 - upcomingDue
 *               properties:
 *                 scope:
 *                   type: string
 *                   enum: [personal, overview]
 *                   example: personal
 *                 canViewOverview:
 *                   type: boolean
 *                   description: Whether the current user may request the overview
 *                   example: false
 *                 generatedAt:
 *                   type: string
 *                   format: date-time
 *                   example: 2024-01-01T00:00:00.000Z
 *                 counts:
 *                   type: object
 *                   description: Open, completed, overdue and urgent cards. Overdue and urgent are subsets of open.
 *                 projects:
 *                   type: array
 *                   description: Completed and total cards per project
 *                   items:
 *                     type: object
 *                 priorityBreakdown:
 *                   type: object
 *                   description: Open cards per priority
 *                 tasks:
 *                   type: array
 *                   description: Open cards by urgency and due date. In the overview, only the urgent and overdue ones.
 *                   items:
 *                     type: object
 *                 tasksTotal:
 *                   type: number
 *                   description: Number of cards `tasks` was cut from
 *                   example: 24
 *                 upcomingDue:
 *                   type: array
 *                   description: Open cards due within the next 7 days
 *                   items:
 *                     type: object
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         $ref: '#/components/responses/Forbidden'
 */

const Scopes = {
  PERSONAL: 'personal',
  OVERVIEW: 'overview',
};

const Errors = {
  NOT_ENOUGH_RIGHTS: {
    notEnoughRights: 'Not enough rights',
  },
};

module.exports = {
  inputs: {
    scope: {
      type: 'string',
      isIn: Object.values(Scopes),
      defaultsTo: Scopes.PERSONAL,
    },
    tasksLimit: {
      type: 'number',
      isInteger: true,
      min: 1,
      max: 100,
      defaultsTo: 10,
    },
    subscribe: {
      type: 'boolean',
    },
  },

  exits: {
    notEnoughRights: {
      responseType: 'forbidden',
    },
  },

  async fn(inputs) {
    const { currentUser } = this.req;

    const managerProjectIds = await sails.helpers.users.getManagerProjectIds(currentUser.id);

    // Both already see whole projects without being a member of their boards
    const canViewOverview = currentUser.role === User.Roles.ADMIN || managerProjectIds.length > 0;

    if (inputs.scope === Scopes.OVERVIEW && !canViewOverview) {
      throw Errors.NOT_ENOUGH_RIGHTS;
    }

    // The same reach as in `projects/index`
    const fullyVisibleProjectIds = [...managerProjectIds];

    if (currentUser.role === User.Roles.ADMIN) {
      const sharedProjects = await Project.qm.getShared({
        exceptIdOrIds: managerProjectIds,
      });

      fullyVisibleProjectIds.push(...sails.helpers.utils.mapRecords(sharedProjects));
    }

    const boardMemberships = await BoardMembership.qm.getByUserId(currentUser.id);
    const fullyVisibleBoards = await Board.qm.getByProjectIds(fullyVisibleProjectIds);

    const boardIds = _.union(
      sails.helpers.utils.mapRecords(boardMemberships, 'boardId'),
      sails.helpers.utils.mapRecords(fullyVisibleBoards),
    );

    const dashboard = await sails.helpers.dashboard.getOne.with({
      boardIds,
      tasksLimit: inputs.tasksLimit,
      ...(inputs.scope === Scopes.PERSONAL && {
        memberUserId: currentUser.id,
      }),
    });

    // A project nobody has added a card to yet is still a project to report on
    if (inputs.scope === Scopes.OVERVIEW) {
      const boards = await Board.qm.getByIds(boardIds);

      const projects = await Project.qm.getByIds(
        _.union(fullyVisibleProjectIds, sails.helpers.utils.mapRecords(boards, 'projectId', true)),
      );

      const countedProjectIdsSet = new Set(sails.helpers.utils.mapRecords(dashboard.projects));

      projects.forEach((project) => {
        if (!project.isHidden && !countedProjectIdsSet.has(project.id)) {
          dashboard.projects.push({ ..._.pick(project, ['id', 'name']), total: 0, completed: 0 });
        }
      });
    }

    dashboard.projects.sort(
      (project1, project2) =>
        project2.total - project2.completed - (project1.total - project1.completed) ||
        project1.name.localeCompare(project2.name) ||
        project1.id.localeCompare(project2.id),
    );

    if (inputs.subscribe && this.req.isSocket) {
      boardIds.forEach((boardId) => {
        sails.sockets.join(this.req, `dashboard:${boardId}`);
      });
    }

    return {
      item: {
        canViewOverview,
        scope: inputs.scope,
        ...dashboard,
      },
    };
  },
};
