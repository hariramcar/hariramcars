import mongoose from 'mongoose';

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

const connectDB = async () => {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    cached.promise = mongoose.connect(process.env.MONGODB_URI, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    }).then(async (mongoose) => {
      console.log('✅ MongoDB connected');
      // Optional env-only admin seed (existing MongoDB users are untouched)
      try {
        const seedEmail = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
        const seedPassword = String(process.env.ADMIN_PASSWORD || '');
        if (seedEmail && seedPassword.length >= 12) {
          const User = (await import('../models/User.js')).default;
          const existingAdmin = await User.findOne({ email: seedEmail });
          if (!existingAdmin) {
            await User.create({
              name: String(process.env.ADMIN_NAME || 'Admin').trim(),
              email: seedEmail,
              password: seedPassword,
              role: 'admin',
            });
            console.log('✅ Seeded admin user from environment config');
          }
        }
      } catch (err) {
        console.error('Auto-seed error:', err.message);
      }
      return mongoose;
    }).catch(err => {
      console.error('❌ MongoDB connection error:', err.message);
      cached.promise = null;
      throw err;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
};

export default connectDB;
