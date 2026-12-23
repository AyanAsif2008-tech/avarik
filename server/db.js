const mongoose = require('mongoose');

// Serverless functions are re-used between requests, so keep one cached connection (and its pending promise).
let cached = global.__avarikMongo;
if (!cached) cached = global.__avarikMongo = { conn: null, promise: null };

/** Connects to MongoDB Atlas once and re-uses the connection. Throws if MONGODB_URI is missing or unreachable. */
async function connectDB() {
  if (cached.conn) return cached.conn;
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  if (!cached.promise) {
    mongoose.set('strictQuery', true);
    cached.promise = mongoose
      .connect(uri, { bufferCommands: false, serverSelectionTimeoutMS: 8000, maxPoolSize: 5 })
      .then((m) => m)
      .catch((err) => { cached.promise = null; throw err; });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}

module.exports = { connectDB };
