const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    await mongoose.connect(
      "mongodb+srv://prabinthapaparbin33_db_user:loF7grCRKmqNG5Nl@sajilobihe.yapqai8.mongodb.net/sajilobihe?retryWrites=true&w=majority"
    );

    console.log("MongoDB Connected Successfully!");
  } catch (error) {
    console.error("MongoDB Connection Failed:", error);
    process.exit(1);
  }
};

module.exports = connectDB;






