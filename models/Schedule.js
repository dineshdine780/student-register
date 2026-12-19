
const mongoose = require("mongoose");

const scheduleSchema = new mongoose.Schema(
  {
    batch1: {
      type: String,
      required: true
    },

    course1: {
      type: String,
      required: true
    },

    
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      default: null
    },
    
    
    capacity: {
      type: Number,
      default: 30,
      min: 1
    },

    enrolledCount: {
  type: Number,
  default: 0,
  min: 0
},

    startdate: {
      type: String,
      required: true
    },

    enddate: {
      type: String,
      required: true
    },

    time: {
      type: String,
      required: true
    },

    instruct: {
      type: String,
      required: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Schedule", scheduleSchema);
