import mongoose from 'mongoose';

// Mongo db connection 
export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn('MONGODB_URI is not set; database operations will return 503.');
    return;
  }

  try {
    await mongoose.connect(uri);
    console.log("MongoDB connected");
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
  }
}
