/*!
 * Copyright (c) 2024 PLANKA Software GmbH
 * Licensed under the Fair Use License: https://github.com/plankanban/planka/blob/master/LICENSE.md
 */

/* Query methods */

const getOneByUserId = (userId) => DiscordCredential.findOne({ userId });

const createOrUpdateOne = async (userId, values) => {
  const discordCredential = await DiscordCredential.updateOne({ userId }).set({ ...values });

  if (discordCredential) {
    return discordCredential;
  }

  try {
    return await DiscordCredential.create({ ...values, userId }).fetch();
  } catch (error) {
    if (error.code !== 'E_UNIQUE') {
      throw error;
    }
  }

  // Another login of the same account got there first
  return DiscordCredential.updateOne({ userId }).set({ ...values });
};

const updateOne = (criteria, values) => DiscordCredential.updateOne(criteria).set({ ...values });

// eslint-disable-next-line no-underscore-dangle
const delete_ = (criteria) => DiscordCredential.destroy(criteria).fetch();

module.exports = {
  getOneByUserId,
  createOrUpdateOne,
  updateOne,
  delete: delete_,
};
