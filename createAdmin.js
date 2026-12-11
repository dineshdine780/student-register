require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

const createAdmin = async () => {
  try {
    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
      throw new Error("Admin credentials are missing in .env");
    }

    await mongoose.connect(process.env.MONGO_URI);

    const existingUser = await User.findOne({
      email: process.env.ADMIN_EMAIL
    });

    if (existingUser) {
      if (existingUser.role === "admin") {
        console.log("Admin account already exists.");
        return;
      }

      throw new Error(
        "This email already belongs to a non-admin user. Use another email."
      );
    }

    const hashedPassword = await bcrypt.hash(
      process.env.ADMIN_PASSWORD,
      12
    );

    await User.create({
      name: "Incliff Admin",
      email: process.env.ADMIN_EMAIL,
      password: hashedPassword,
      gender: "Other",
      phone: "0000000000",
      course: "Admin",
      batch: "",
      college: "",
      command: "Admin Account",
      role: "admin"
    });

    console.log("Admin account created successfully!");
  } catch (error) {
    console.error("Admin creation failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();