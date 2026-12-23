/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

const UPCOMING_DAYS = 7;
const UPCOMING_LIMIT = 10;

const WEIGHT_BY_PRIORITY = `CASE card.priority
  WHEN 'urgent' THEN 4
  WHEN 'high' THEN 3
  WHEN 'medium' THEN 2
  WHEN 'low' THEN 1
  ELSE 0
END`;

// The definitions everything on the dashboard is counted with. Completion is the
// native `is_closed` flag, set by the lists of the "closed" type. A deadline that
// was ticked off is met, whatever the date says.
const IS_OPEN = 'NOT card.is_closed';
const IS_DUE_PENDING = `${IS_OPEN} AND card.due_date IS NOT NULL AND card.is_due_completed IS NOT TRUE`;
const IS_OVERDUE = `(${IS_DUE_PENDING} AND card.due_date < $2::timestamp)`;
const IS_URGENT = `(${IS_OPEN} AND card.priority = 'urgent')`;

const CARD_COLUMNS = `card.id,
  card.name,
  card.priority,
  card.due_date AS "dueDate",
  card.is_due_completed AS "isDueCompleted",
  board.id AS "boardId",
  board.name AS "boardName",
  project.id AS "projectId",
  project.name AS "projectName",
  list.id AS "listId",
  list.name AS "listName"`;

module.exports = {
  inputs: {
    // What the user may see, resolved by the caller
    boardIds: {
      type: 'ref',
      required: true,
    },
    // Narrows it down to the cards this user is a member of
    memberUserId: {
      type: 'string',
    },
    tasksLimit: {
      type: 'number',
      defaultsTo: 10,
    },
  },

  async fn(inputs) {
    const now = new Date();
    const upcomingUntil = new Date(now.getTime() + UPCOMING_DAYS * 24 * 60 * 60 * 1000);

    const values = [`{${inputs.boardIds.join(',')}}`, now.toISOString()];

    // Membership is a condition rather than a join, so that a card with several
    // members is still one row
    let membershipCondition = '';
    if (inputs.memberUserId) {
      values.push(inputs.memberUserId);

      membershipCondition = `AND EXISTS (
        SELECT 1 FROM card_membership
        WHERE card_membership.card_id = card.id AND card_membership.user_id = $3
      )`;
    }

    const from = `FROM card
      JOIN list ON list.id = card.list_id AND list.type IN ('active', 'closed')
      JOIN board ON board.id = card.board_id
      JOIN project ON project.id = board.project_id AND NOT project.is_hidden
      WHERE card.board_id = ANY($1::bigint[]) ${membershipCondition}`;

    const tasksCondition = inputs.memberUserId ? IS_OPEN : `(${IS_URGENT} OR ${IS_OVERDUE})`;

    const [projectsResult, tasksResult, upcomingDueResult] = await Promise.all([
      sails.sendNativeQuery(
        `SELECT
          project.id,
          project.name,
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE card.is_closed)::int AS completed,
          COUNT(*) FILTER (WHERE ${IS_OVERDUE})::int AS overdue,
          COUNT(*) FILTER (WHERE ${IS_URGENT})::int AS urgent,
          COUNT(*) FILTER (WHERE ${IS_OPEN} AND card.priority = 'high')::int AS high,
          COUNT(*) FILTER (WHERE ${IS_OPEN} AND card.priority = 'medium')::int AS medium,
          COUNT(*) FILTER (WHERE ${IS_OPEN} AND card.priority = 'low')::int AS low,
          COUNT(*) FILTER (WHERE ${IS_OPEN} AND card.priority IS NULL)::int AS none,
          COUNT(*) FILTER (WHERE ${tasksCondition})::int AS tasks
        ${from}
        GROUP BY project.id`,
        values,
      ),
      sails.sendNativeQuery(
        `SELECT ${CARD_COLUMNS}, ${IS_OVERDUE} AS "isOverdue"
        ${from} AND ${tasksCondition}
        ORDER BY ${WEIGHT_BY_PRIORITY} DESC, card.due_date ASC NULLS LAST, card.id
        LIMIT ${Number(inputs.tasksLimit)}`,
        values,
      ),
      sails.sendNativeQuery(
        `SELECT ${CARD_COLUMNS}
        ${from} AND ${IS_DUE_PENDING}
          AND card.due_date >= $2::timestamp
          AND card.due_date <= $${values.length + 1}::timestamp
        ORDER BY card.due_date, ${WEIGHT_BY_PRIORITY} DESC, card.id
        LIMIT ${UPCOMING_LIMIT}`,
        [...values, upcomingUntil.toISOString()],
      ),
    ]);

    const sum = (fieldName) => _.sumBy(projectsResult.rows, fieldName);

    const total = sum('total');
    const completed = sum('completed');

    return {
      generatedAt: now.toISOString(),
      counts: {
        completed,
        open: total - completed,
        overdue: sum('overdue'),
        urgent: sum('urgent'),
      },
      projects: projectsResult.rows.map((row) => _.pick(row, ['id', 'name', 'total', 'completed'])),
      priorityBreakdown: {
        urgent: sum('urgent'),
        high: sum('high'),
        medium: sum('medium'),
        low: sum('low'),
        none: sum('none'),
      },
      tasks: tasksResult.rows,
      tasksTotal: sum('tasks'),
      upcomingDue: upcomingDueResult.rows,
    };
  },
};
