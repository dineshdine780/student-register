
const User = require("../models/User");
const bcrypt = require("bcryptjs");

// REGISTER USER
exports.registerUser = async (req, res) => {
  try {
    const {
      name,
      password,
      gender,
      phone,
      email,
      course,
      batch,
      college,
      command
    } = req.body;

    // Check existing email
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        error: "Email already registered"
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const newUser = await User.create({
      name,
      password: hashedPassword,
      gender,
      phone,
      email,
      course,
      batch,
      college,
      command
    });

    res.status(201).json({
      message: "Registration successful",
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email
      }
    });

  } catch (error) {
    console.error("Registration Error:", error);

    res.status(500).json({
      error: "Registration failed"
    });
  }
};





const jwt = require("jsonwebtoken");

// LOGIN USER
exports.loginUser = async (req, res) => {
  try {
    const { name, password } = req.body;

    if (!name || !password) {
      return res.status(400).json({
        error: "Please enter username and password"
      });
    }

    // Find user by name
    const user = await User.findOne({ name });

    if (!user) {
      return res.status(401).json({
        error: "Invalid username or password"
      });
    }

    // Compare password
    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        error: "Invalid username or password"
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.status(200).json({
      message: "Login successful",
      token,
      name: user.name
    });

  } catch (error) {
    console.error("Login Error:", error);

    res.status(500).json({
      error: "Login failed"
    });
  }
};

