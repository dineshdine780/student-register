
const Payment = require("../models/Payment");
const Enrollment = require("../models/Enrollment");

// ADD PAYMENT TO A SPECIFIC ENROLLMENT
exports.addPayment = async (req, res) => {
  try {
    const {
      amount,
      paymentMethod,
      paymentDate,
      remarks
    } = req.body;

    const enrollmentId = req.params.id;

    const paymentAmount = Number(amount);

    if (
      amount === undefined ||
      amount === "" ||
      !Number.isFinite(paymentAmount) ||
      paymentAmount <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid payment amount."
      });
    }

    if (!["Cash", "UPI", "Bank Transfer"].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid payment method."
      });
    }

    // Find enrollment
    const enrollment = await Enrollment.findById(enrollmentId)
      .populate("studentId", "name email")
      .populate("courseId", "name")
      .populate("batchId", "batch1");

    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: "Enrollment not found."
      });
    }

    if (enrollment.status !== "active") {
      return res.status(400).json({
        success: false,
        message: "Payment is allowed only for active enrollments."
      });
    }

    const finalFee = Number(enrollment.finalFee);

    // Get payments for this enrollment only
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
    const balance = finalFee - totalPaid;

    if (balance <= 0) {
      return res.status(400).json({
        success: false,
        message: "This enrollment fee is already fully paid."
      });
    }

    if (paymentAmount > balance) {
      return res.status(400).json({
        success: false,
        message: `Payment cannot exceed the remaining balance of ₹${balance}.`
      });
    }

    // Create payment
    const payment = await Payment.create({
      studentId: enrollment.studentId._id,
      enrollmentId: enrollment._id,
      batchId: enrollment.batchId._id,
      amount: paymentAmount,
      paymentMethod,
      paymentDate: paymentDate || new Date(),
      remarks: remarks || ""
    });

    const updatedTotalPaid = totalPaid + paymentAmount;
    const updatedBalance = finalFee - updatedTotalPaid;

    res.status(201).json({
      success: true,
      message: "Payment recorded successfully.",
      payment,
      summary: {
        course: enrollment.courseId.name,
        batch: enrollment.batchId.batch1,
        courseFee: enrollment.courseFee,
        discount: enrollment.discount,
        finalFee,
        totalPaid: updatedTotalPaid,
        balance: updatedBalance,
        paymentStatus:
          updatedBalance === 0
            ? "Paid"
            : "Partial"
      }
    });

  } catch (error) {
    console.error("Add Payment Error:", error);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// GET PAYMENT HISTORY FOR ONE ENROLLMENT
exports.getStudentPayments = async (req, res) => {
  try {
    const enrollmentId = req.params.id;

    const enrollment = await Enrollment.findById(enrollmentId)
      .populate("studentId", "name email")
      .populate("courseId", "name")
      .populate("batchId", "batch1");

    if (!enrollment) {
      return res.status(404).json({
        success: false,
        message: "Enrollment not found."
      });
    }

    const payments = await Payment.find({
      enrollmentId: enrollment._id
    }).sort({
      paymentDate: -1,
      createdAt: -1
    });

    const totalPaid = payments.reduce(
      (total, payment) => total + payment.amount,
      0
    );

    const finalFee = Number(enrollment.finalFee);
    const balance = Math.max(0, finalFee - totalPaid);

    res.status(200).json({
      success: true,

      enrollment: {
        _id: enrollment._id,
        student: enrollment.studentId,
        course: enrollment.courseId,
        batch: enrollment.batchId,
        courseFee: enrollment.courseFee,
        discount: enrollment.discount,
        finalFee,
        joinedDate: enrollment.joinedDate,
        status: enrollment.status
      },

      feeDetails: {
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
      },

      payments
    });

  } catch (error) {
    console.error("Get Payment History Error:", error);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
