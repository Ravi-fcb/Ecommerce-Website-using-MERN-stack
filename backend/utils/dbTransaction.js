const mongoose = require('mongoose');
const { isTransactionsSupported } = require('../config/db');

/**
 * Executes a multi-document callback inside a MongoDB transaction when supported
 * (Atlas / Replica Set), and falls back cleanly on standalone MongoDB instances.
 */
const runWithTransaction = async (work) => {
  if (!isTransactionsSupported()) {
    return work(null);
  }

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error) {
    // Fallback if topology changed or transactions are unsupported on this node
    if (
      error.message &&
      error.message.includes('Transaction numbers are only allowed on a replica set')
    ) {
      return work(null);
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

module.exports = { runWithTransaction };
