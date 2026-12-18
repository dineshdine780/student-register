
const User = require("../models/User");
const Schedule = require("../models/Schedule");
const Course = require("../models/Course");


exports.getDashboardStats = async (req, res) => {
  try {
    const totalStudents = await User.countDocuments({
      role: "student"
    });

    const totalBatches = await Schedule.distinct("batch1");

    const totalSchedules = await Schedule.countDocuments();

    const recentStudents = await User.find({
      role: "student"
    })
      .select("-password")
      .populate("courseId", "name")
      .populate("batchId", "batch1 capacity enrolledCount")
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
      .populate("courseId", "name")
      .populate("batchId", "batch1 capacity enrolledCount")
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



exports.assignStudent = async (req, res) => {
  let reservedBatchId = null;

  try {
    const { courseId, batchId } = req.body;
    const studentId = req.params.id;

    if (!courseId || !batchId) {
      return res.status(400).json({
        success: false,
        message: "Please select both course and batch."
      });
    }

    
    const student = await User.findOne({
      _id: studentId,
      role: "student"
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found."
      });
    }

    if (student.assignmentStatus === "approved") {
      return res.status(400).json({
        success: false,
        message: "Student has already been assigned a batch."
      });
    }

    
    const course = await Course.findOne({
      _id: courseId,
      status: "active"
    });

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Selected course not found or inactive."
      });
    }

    
    const batch = await Schedule.findOneAndUpdate(
      {
        _id: batchId,
        courseId: course._id,
        $expr: {
          $lt: [
            { $ifNull: ["$enrolledCount", 0] },
            { $ifNull: ["$capacity", 30] }
          ]
        }
      },
      {
        $inc: {
          enrolledCount: 1
        }
      },
      {
        new: true
      }
    ).populate("courseId", "name");

    if (!batch) {
      return res.status(400).json({
        success: false,
        message: "Selected batch is full or does not belong to this course. Please select another batch."
      });
    }

    reservedBatchId = batch._id;

    
    const updatedStudent = await User.findOneAndUpdate(
      {
        _id: studentId,
        role: "student",
        $or: [
          { assignmentStatus: "pending" },
          { assignmentStatus: { $exists: false } }
        ]
      },
      {
        $set: {
          course: course.name,
          batch: batch.batch1,
          courseId: course._id,
          batchId: batch._id,
          assignmentStatus: "approved"
        }
      },
      {
        new: true,
        runValidators: true
      }
    )
      .select("-password")
      .populate("courseId", "name")
      .populate("batchId", "batch1 capacity enrolledCount");

    if (!updatedStudent) {
      
      await Schedule.updateOne(
        { _id: reservedBatchId, enrolledCount: { $gt: 0 } },
        { $inc: { enrolledCount: -1 } }
      );

      reservedBatchId = null;

      return res.status(409).json({
        success: false,
        message: "Student assignment has already been changed. Refresh and try again."
      });
    }

    reservedBatchId = null;

    res.status(200).json({
      success: true,
      message: "Student assigned and approved successfully.",
      student: updatedStudent
    });

  } catch (error) {
    
    if (reservedBatchId) {
      await Schedule.updateOne(
        { _id: reservedBatchId, enrolledCount: { $gt: 0 } },
        { $inc: { enrolledCount: -1 } }
      );
    }

    console.error("Assign Student Error:", error);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};



exports.updateStudent = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      gender,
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

    
    if (student.assignmentStatus === "approved" && student.batchId) {
      await Schedule.updateOne(
        {
          _id: student.batchId,
          enrolledCount: { $gt: 0 }
        },
        {
          $inc: { enrolledCount: -1 }
        }
      );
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




exports.setStudentFee = async (req, res) => {
  try {
    const { discount } = req.body;
    const studentId = req.params.id;

    // Validate discount
    const discountAmount = Number(discount);

    if (
      discount === undefined ||
      !Number.isFinite(discountAmount) ||
      discountAmount < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid discount amount."
      });
    }

    // Find student
    const student = await User.findOne({
      _id: studentId,
      role: "student"
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found."
      });
    }

    // Get assigned course or requested course
    const selectedCourseId =
      student.courseId || student.requestedCourseId;

    if (!selectedCourseId) {
      return res.status(400).json({
        success: false,
        message: "No course selected for this student."
      });
    }

    // Find course
    const course = await Course.findById(selectedCourseId);

    if (!course) {
      return res.status(404).json({
        success: false,
        message: "Course not found."
      });
    }

    // Keep previously fixed course fee
    const originalFee = student.courseFee ?? course.fee;

    if (discountAmount > originalFee) {
      return res.status(400).json({
        success: false,
        message: "Discount cannot be greater than course fee."
      });
    }

    // Calculate final fee
    const finalFee = originalFee - discountAmount;

    // Save student fee details
    student.courseFee = originalFee;
    student.discount = discountAmount;
    student.finalFee = finalFee;

    await student.save();

    res.status(200).json({
      success: true,
      message: "Student fee updated successfully.",
      feeDetails: {
        courseFee: student.courseFee,
        discount: student.discount,
        finalFee: student.finalFee
      }
    });

  } catch (error) {
    console.error("Set Student Fee Error:", error);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
