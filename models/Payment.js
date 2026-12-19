
const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    enrollmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Enrollment",
      required: true
    },

    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Schedule",
      required: true
    },

    amount: {
      type: Number,
      required: true,
      min: 1
    },

    paymentMethod: {
      type: String,
      enum: ["Cash", "UPI", "Bank Transfer"],
      required: true
    },

    paymentDate: {
      type: Date,
      required: true,
      default: Date.now
    },

    remarks: {
      type: String,
      default: "",
      trim: true
    }
  },
  {
    timestamps: true
  }
);

// Faster payment lookup by enrollment and batch
paymentSchema.index({ enrollmentId: 1, paymentDate: -1 });
paymentSchema.index({ batchId: 1 });

module.exports = mongoose.model("Payment", paymentSchema);
