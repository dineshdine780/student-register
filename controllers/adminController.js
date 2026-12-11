const User = require("../models/User");
const Schedule = require("../models/Schedule");

exports.getDashboardStats = async (req, res) => {
  try {
    const totalStudents = await User.countDocuments({
      role: "student"
    });

    const totalBatches = await Schedule.distinct("batch");

    const totalSchedules = await Schedule.countDocuments();

    const recentStudents = await User.find({
      role: "student"
    })
      .select("-password")
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        totalBatches: totalBatches.length,
        totalSchedules
      },
      recentStudents
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


exports.getAllStudents = async (req, res) => {
  try {
    const students = await User.find({
      role: "student"
    })
      .select("-password")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: students.length,
      students
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// UPDATE STUDENT
exports.updateStudent = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      gender,
      course,
      batch,
      college,
      command
    } = req.body;

    const student = await User.findOne({
      _id: req.params.id,
      role: "student"
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found."
      });
    }

    // Check whether another user already uses this email
    if (email) {
      const existingUser = await User.findOne({
        email: email.toLowerCase().trim(),
        _id: { $ne: student._id }
      });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: "Email already exists."
        });
      }
    }

    student.name = name?.trim() ?? student.name;
    student.email = email?.toLowerCase().trim() ?? student.email;
    student.phone = phone ?? student.phone;
    student.gender = gender ?? student.gender;
    student.course = course ?? student.course;
    student.batch = batch ?? student.batch;
    student.college = college ?? student.college;
    student.command = command ?? student.command;

    await student.save();

    res.status(200).json({
      success: true,
      message: "Student updated successfully.",
      student
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// DELETE STUDENT
exports.deleteStudent = async (req, res) => {
  try {
    const student = await User.findOneAndDelete({
      _id: req.params.id,
      role: "student"
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found."
      });
    }

    res.status(200).json({
      success: true,
      message: "Student deleted successfully."
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};