const mongoose = require('mongoose');

let transactionsSupported = false;

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is not defined');
  }

  const conn = await mongoose.connect(uri);

  try {
    const admin = conn.connection.db.admin();
    const hello = await admin.command({ hello: 1 });
    transactionsSupported = Boolean(hello.setName || hello.msg === 'isdbgrid');
  } catch {
    transactionsSupported = false;
  }

  console.log(
    `MongoDB connected: ${conn.connection.host} (Transactions: ${
      transactionsSupported ? 'enabled' : 'standalone fallback'
    })`
  );
  return conn;
};

const isTransactionsSupported = () => transactionsSupported;

module.exports = { connectDB, isTransactionsSupported };
