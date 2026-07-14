const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/ai_talent_pipeline');
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`========================================================================`);
    console.error(`DATABASE WARNING: Failed to connect to MongoDB: ${error.message}`);
    console.error(`The gateway will execute but candidates will not persist permanently.`);
    console.error(`Ensure MongoDB is active on default port 27017 for data persistence.`);
    console.error(`========================================================================`);
  }
};

module.exports = connectDB;
