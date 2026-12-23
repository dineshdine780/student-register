
const User = require("../models/User");
const Course = require("../models/Course");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");


exports.registerUser = async (req, res) => {
  try {
    const {
      name,
      password,
      gender,
      phone,
      email,
      college,
      command,
      requestedCourseId
    } = req.body;

    if (
      !name ||
      !password ||
      !gender ||
      !phone ||
      !email ||
      !command ||
      !requestedCourseId
    ) {
      return res.status(400).json({
        error: "Please fill all required fields and select a course"
      });
    }

 
    if (!require("mongoose").isValidObjectId(requestedCourseId)) {
      return res.status(400).json({
        error: "Invalid course selected"
      });
    }

    
    const selectedCourse = await Course.findOne({
      _id: requestedCourseId,
      status: "active"
    });

    if (!selectedCourse) {
      return res.status(400).json({
        error: "Selected course is unavailable"
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(400).json({
        error: "Email already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      name: name.trim(),
      password: hashedPassword,
      gender,
      phone,
      email: normalizedEmail,

      
      requestedCourseId: selectedCourse._id,

      
      course: "",
      batch: "",
      courseId: null,
      batchId: null,
      assignmentStatus: "pending",

      college: college || "",
      command,
      role: "student"
    });

    res.status(201).json({
      message: "Registration successful. Waiting for admin approval.",
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        requestedCourse: selectedCourse.name,
        assignmentStatus: newUser.assignmentStatus
      }
    });

  } catch (error) {
    console.error("Registration Error:", error);

    res.status(500).json({
      error: "Registration failed"
    });
  }
};



exports.loginUser = async (req, res) => {
  try {
    const { name, password } = req.body;

    if (!name || !password) {
      return res.status(400).json({
        error: "Please enter username and password"
      });
    }

    const user = await User.findOne({ name: name.trim() });

    if (!user) {
      return res.status(401).json({
        error: "Invalid username or password"
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        error: "Invalid username or password"
      });
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.status(200).json({
      message: "Login successful",
      token,
      userId: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      assignmentStatus: user.assignmentStatus,
      courseId: user.courseId,
      batchId: user.batchId
    });

  } catch (error) {
    console.error("Login Error:", error);

    res.status(500).json({
      error: "Login failed"
    });
  }
};



exports.adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Please enter email and password"
      });
    }

    const user = await User.findOne({
      email: email.toLowerCase().trim()
    });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    if (user.role !== "admin") {
      return res.status(403).json({
        message: "Access denied. Admin only."
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.status(200).json({
      message: "Admin login successful",
      token,
      name: user.name,
      email: user.email,
      role: user.role
    });

  } catch (error) {
    console.error("Admin Login Error:", error);

    res.status(500).json({
      message: "Admin login failed"
    });
  }
};

 
