
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    password: {
      type: String,
      required: true
    },

    gender: {
      type: String,
      required: true
    },

    phone: {
      type: String,
      required: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    course: {
      type: String,
      default: ""
    },

    batch: {
      type: String,
      default: ""
    },

    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      default: null
    },

    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Schedule",
      default: null
    },

    assignmentStatus: {
      type: String,
      enum: ["pending", "approved"],
      default: "pending"
    },

    requestedCourseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      default: null
    },


    courseFee: {
     type: Number,
     default: null,
     min: 0
    },

    // Student-specific discount
    discount: {
      type: Number,
      default: 0,
      min: 0
    },

    // Final course fee fixed for this student
    finalFee: {
      type: Number,
      default: 0,
      min: 0
    },

    college: {
      type: String,
      default: ""
    },

    command: {
      type: String,
      required: true
    },

    role: {
      type: String,
      enum: ["student", "admin"],
      default: "student"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
