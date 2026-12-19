
const mongoose = require("mongoose");

const enrollmentSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true
    },

    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Schedule",
      required: true
    },

    // Fee details for this particular enrollment
    courseFee: {
      type: Number,
      required: true,
      min: 0
    },

    discount: {
      type: Number,
      default: 0,
      min: 0
    },

    finalFee: {
      type: Number,
      required: true,
      min: 0
    },

    // Enrollment status
    status: {
      type: String,
      enum: ["active", "completed", "cancelled"],
      default: "active"
    },

    joinedDate: {
      type: Date,
      default: Date.now
    },

    completedDate: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Same student should not be enrolled twice
// in the same batch.
enrollmentSchema.index(
  {
    studentId: 1,
    batchId: 1
  },
  {
    unique: true
  }
);

module.exports = mongoose.model(
  "Enrollment",
  enrollmentSchema
);
