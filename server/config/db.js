const mongoose = require("mongoose");

const connectDB = async () => {
  const mongoURI = process.env.MONGO_URI;

  try {
    console.log("Connecting to Cloud MongoDB Atlas...");
    await mongoose.connect(mongoURI);
    console.log("✅ MongoDB Atlas Cloud Connected Successfully");
  } catch (error) {
    console.error("❌ Cloud MongoDB Connection Failed:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;