
const Payment = require("../models/Payment");
const User = require("../models/User");

// ADD STUDENT PAYMENT
exports.addPayment = async (req, res) => {
  try {
    const { amount, paymentMethod, paymentDate, remarks } = req.body;
    const studentId = req.params.id;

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

    if (
      !["Cash", "UPI", "Bank Transfer"].includes(paymentMethod)
    ) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid payment method."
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

    if (student.courseFee == null || student.finalFee == null) {
      return res.status(400).json({
        success: false,
        message: "Please set the student's course fee first."
      });
    }

    const finalFee = Number(student.finalFee);

    const paidPayments = await Payment.aggregate([
      {
        $match: {
          studentId: student._id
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
        message: "This student's fee is already fully paid."
      });
    }

    if (paymentAmount > balance) {
      return res.status(400).json({
        success: false,
        message: `Payment cannot exceed the remaining balance of ₹${balance}.`
      });
    }

    const payment = await Payment.create({
      studentId: student._id,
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
        originalFee: student.courseFee,
        discount: student.discount,
        finalFee,
        totalPaid: updatedTotalPaid,
        balance: updatedBalance,
        paymentStatus:
          updatedBalance === 0
            ? "Paid"
            : updatedTotalPaid > 0
            ? "Partial"
            : "Pending"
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


// GET STUDENT PAYMENT HISTORY
exports.getStudentPayments = async (req, res) => {
  try {
    const studentId = req.params.id;

    const student = await User.findOne({
      _id: studentId,
      role: "student"
    }).select("-password");

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found."
      });
    }

    const payments = await Payment.find({
      studentId: student._id
    }).sort({ paymentDate: -1, createdAt: -1 });

    const totalPaid = payments.reduce(
      (total, payment) => total + payment.amount,
      0
    );

    const finalFee = Number(student.finalFee || 0);
    const balance = Math.max(0, finalFee - totalPaid);

    res.status(200).json({
      success: true,

      student: {
        _id: student._id,
        name: student.name,
        email: student.email
      },

      feeDetails: {
        courseFee: student.courseFee || 0,
        discount: student.discount || 0,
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
