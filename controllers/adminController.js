
const User = require("../models/User");
const Schedule = require("../models/Schedule");
const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const Payment = require("../models/Payment");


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
  let createdEnrollmentId = null;

  try {
    const { courseId, batchId } = req.body;
    const studentId = req.params.id;

    if (!courseId || !batchId) {
      return res.status(400).json({
        success: false,
        message: "Please select both course and batch."
      });
    }

    // 1. Find student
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

    // 2. Check whether this student is already enrolled in this batch
    const existingEnrollment = await Enrollment.findOne({
      studentId,
      batchId
    });

    if (existingEnrollment) {
      return res.status(409).json({
        success: false,
        message: "Student is already enrolled in this batch."
      });
    }

    // 3. Find active course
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

    // 4. Reserve batch seat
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
    );

    if (!batch) {
      return res.status(400).json({
        success: false,
        message: "Selected batch is full or does not belong to this course."
      });
    }

    reservedBatchId = batch._id;

    // 5. Create separate enrollment
    const enrollment = await Enrollment.create({
      studentId: student._id,
      courseId: course._id,
      batchId: batch._id,

      courseFee: course.fee,
      discount: 0,
      finalFee: course.fee,

      status: "active",
      joinedDate: new Date()
    });

    createdEnrollmentId = enrollment._id;

    // 6. Update legacy student fields for existing frontend compatibility
    student.course = course.name;
    student.batch = batch.batch1;
    student.courseId = course._id;
    student.batchId = batch._id;
    student.assignmentStatus = "approved";

    await student.save();

    // 7. Populate enrollment details
    const populatedEnrollment = await Enrollment.findById(
      enrollment._id
    )
      .populate("courseId", "name fee")
      .populate("batchId", "batch1 capacity enrolledCount")
      .populate("studentId", "name email phone");

    // Successfully completed
    reservedBatchId = null;
    createdEnrollmentId = null;

    return res.status(200).json({
      success: true,
      message: "Student enrolled successfully.",
      enrollment: populatedEnrollment
    });

  } catch (error) {

    // Rollback enrollment if something fails
    if (createdEnrollmentId) {
      await Enrollment.findByIdAndDelete(createdEnrollmentId);
    }

    // Release reserved batch seat
    if (reservedBatchId) {
      await Schedule.updateOne(
        {
          _id: reservedBatchId,
          enrolledCount: { $gt: 0 }
        },
        {
          $inc: { enrolledCount: -1 }
        }
      );
    }

    console.error("Assign Student Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Student is already enrolled in this batch."
      });
    }

    return res.status(500).json({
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





exports.setEnrollmentFee = async (req, res) => {
  try {
    const { discount } = req.body;
    const enrollmentId = req.params.id;

    const discountAmount = Number(discount);

    if (
      discount === undefined ||
      discount === "" ||
      !Number.isFinite(discountAmount) ||
      discountAmount < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid discount amount."
      });
    }

    // Find enrollment
    const enrollment = await Enrollment.findById(enrollmentId);

    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: "Enrollment not found."
      });
    }

    const originalFee = Number(enrollment.courseFee);

    if (discountAmount > originalFee) {
      return res.status(400).json({
        success: false,
        message: "Discount cannot be greater than course fee."
      });
    }

    const finalFee = originalFee - discountAmount;

    // Check already paid amount
    const paidPayments = await Payment.aggregate([
      {
        $match: {
          enrollmentId: enrollment._id
        }
      },
      {
        $group: {
          _id: null,
          totalPaid: { $sum: "$amount" }
        }
      }
    ]);

    const totalPaid = paidPayments[0]?.totalPaid || 0;

    if (finalFee < totalPaid) {
      return res.status(400).json({
        success: false,
        message: "Final fee cannot be less than the amount already paid."
      });
    }

    // Update enrollment fee
    enrollment.discount = discountAmount;
    enrollment.finalFee = finalFee;

    await enrollment.save();

    res.status(200).json({
      success: true,
      message: "Enrollment fee updated successfully.",
      feeDetails: {
        courseFee: enrollment.courseFee,
        discount: enrollment.discount,
        finalFee: enrollment.finalFee,
        totalPaid,
        balance: finalFee - totalPaid
      }
    });

  } catch (error) {
    console.error("Set Enrollment Fee Error:", error);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};



exports.getStudentEnrollmentHistory = async (req, res) => {
  try {
    const studentId = req.params.id;

    const student = await User.findOne({
      _id: studentId,
      role: "student"
    }).select("name email");

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found."
      });
    }

    const enrollments = await Enrollment.find({
      studentId
    })
      .populate("courseId", "name fee")
      .populate("batchId", "batch1 startdate enddate time")
      .sort({ joinedDate: -1 });

    res.status(200).json({
      success: true,
      student,
      count: enrollments.length,
      enrollments
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


exports.getAllBatches = async (req, res) => {
  try {
    const batches = await Schedule.find()
      .populate("courseId", "name fee")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: batches.length,
      batches
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};



exports.getBatchStudents = async (req, res) => {
  try {
    const batchId = req.params.id;

    // Find batch
    const batch = await Schedule.findById(batchId)
      .populate("courseId", "name fee");

    if (!batch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found."
      });
    }

    // Get batch enrollments
    const enrollments = await Enrollment.find({
      batchId,
      status: { $ne: "cancelled" }
    })
      .populate("studentId", "name email phone")
      .populate("courseId", "name fee")
      .sort({ joinedDate: -1 });

    // Get payment totals for each enrollment
    const paymentSummary = await Payment.aggregate([
      {
        $match: {
          batchId: batch._id
        }
      },
      {
        $group: {
          _id: "$enrollmentId",
          totalPaid: {
            $sum: "$amount"
          }
        }
      }
    ]);

    // Convert payment totals into a lookup object
    const paymentMap = {};

    paymentSummary.forEach((payment) => {
      paymentMap[payment._id.toString()] =
        payment.totalPaid;
    });

    // Add individual payment details
    const studentDetails = enrollments.map((enrollment) => {
      const totalPaid =
        paymentMap[enrollment._id.toString()] || 0;

      const finalFee = Number(enrollment.finalFee);

      const balance = Math.max(0, finalFee - totalPaid);

      return {
        enrollment,
        courseFee: enrollment.courseFee,
        discount: enrollment.discount,
        finalFee,
        totalPaid,
        balance,

        paymentStatus:
          balance === 0
            ? "Paid"
            : totalPaid > 0
            ? "Partial"
            : "Pending"
      };
    });

    // Batch totals
    const totalExpectedFees = studentDetails.reduce(
      (total, student) => total + student.finalFee,
      0
    );

    const totalCollected = studentDetails.reduce(
      (total, student) => total + student.totalPaid,
      0
    );

    const outstandingBalance =
      totalExpectedFees - totalCollected;

    res.status(200).json({
      success: true,

      batch,

      summary: {
        totalStudents: studentDetails.length,
        totalExpectedFees,
        totalCollected,
        outstandingBalance
      },

      students: studentDetails
    });

  } catch (error) {
    console.error("Get Batch Students Error:", error);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
