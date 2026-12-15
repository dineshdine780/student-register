
const mongoose = require("mongoose");
const Schedule = require("../models/Schedule");
const Course = require("../models/Course");


exports.getSchedules = async (req, res) => {
  try {
    const schedules = await Schedule.find()
      .populate("courseId", "name duration status")
      .sort({ createdAt: -1 });

    res.status(200).json(schedules);
  } catch (error) {
    console.error("Schedule Error:", error);

    res.status(500).json({
      message: "Failed to fetch schedules",
      error: error.message
    });
  }
};


exports.createSchedule = async (req, res) => {
  try {
    const {
      batch1,
      courseId,
      capacity,
      startdate,
      enddate,
      time,
      instruct
    } = req.body;

    if (
      !batch1 ||
      !courseId ||
      !startdate ||
      !enddate ||
      !time ||
      !instruct
    ) {
      return res.status(400).json({
        message: "Please fill all required fields"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({
        message: "Invalid course selected"
      });
    }

    const course = await Course.findById(courseId);

    if (!course || course.status !== "active") {
      return res.status(400).json({
        message: "Selected course is unavailable"
      });
    }

    const batchCapacity = Number(capacity);

    if (!Number.isInteger(batchCapacity) || batchCapacity < 1) {
      return res.status(400).json({
        message: "Capacity must be a positive whole number"
      });
    }

    const schedule = await Schedule.create({
      batch1,
      course1: course.name,
      courseId: course._id,
      capacity: batchCapacity,
      enrolledCount: 0,
      startdate,
      enddate,
      time,
      instruct
    });

    res.status(201).json({
      message: "Batch created successfully",
      schedule
    });
  } catch (error) {
    console.error("Create Schedule Error:", error);

    res.status(500).json({
      message: "Failed to create batch",
      error: error.message
    });
  }
};


exports.updateSchedule = async (req, res) => {
  try {
    const {
      batch1,
      course1,
      courseId,
      capacity,
      startdate,
      enddate,
      time,
      instruct
    } = req.body;

    const existingSchedule = await Schedule.findById(req.params.id);

    if (!existingSchedule) {
      return res.status(404).json({
        message: "Batch not found"
      });
    }

    const updateData = {};

   
    if (batch1 !== undefined) updateData.batch1 = batch1;
    if (startdate !== undefined) updateData.startdate = startdate;
    if (enddate !== undefined) updateData.enddate = enddate;
    if (time !== undefined) updateData.time = time;
    if (instruct !== undefined) updateData.instruct = instruct;

    const conditions = [];

    
    if (courseId) {
      if (!mongoose.Types.ObjectId.isValid(courseId)) {
        return res.status(400).json({
          message: "Invalid course selected"
        });
      }

      const course = await Course.findById(courseId);

      if (!course || course.status !== "active") {
        return res.status(400).json({
          message: "Selected course is unavailable"
        });
      }

      
      conditions.push({
        $eq: [
          { $ifNull: ["$enrolledCount", 0] },
          0
        ]
      });

      updateData.courseId = course._id;
      updateData.course1 = course.name;
    } else if (course1 !== undefined) {
      if (
        course1 !== existingSchedule.course1 &&
        existingSchedule.enrolledCount > 0
      ) {
        return res.status(400).json({
          message: "Cannot change the course because students are already enrolled"
        });
      }

      updateData.course1 = course1;
    }

    
    if (capacity !== undefined) {
      const batchCapacity = Number(capacity);

      if (!Number.isInteger(batchCapacity) || batchCapacity < 1) {
        return res.status(400).json({
          message: "Capacity must be a positive whole number"
        });
      }

      updateData.capacity = batchCapacity;

      
      conditions.push({
        $lte: [
          { $ifNull: ["$enrolledCount", 0] },
          batchCapacity
        ]
      });
    }

    
    const filter = {
      _id: req.params.id
    };

    if (conditions.length > 0) {
      filter.$expr = {
        $and: conditions
      };
    }

    const schedule = await Schedule.findOneAndUpdate(
      filter,
      { $set: updateData },
      {
        new: true,
        runValidators: true
      }
    ).populate("courseId", "name duration status");

    if (!schedule) {
      return res.status(400).json({
        message: "Update not allowed. Check enrolled students, batch capacity, or course assignment."
      });
    }

    res.status(200).json({
      message: "Batch updated successfully",
      schedule
    });
  } catch (error) {
    console.error("Update Schedule Error:", error);

    res.status(500).json({
      message: "Failed to update batch",
      error: error.message
    });
  }
};


exports.deleteSchedule = async (req, res) => {
  try {
    
    const schedule = await Schedule.findOneAndDelete({
      _id: req.params.id,
      $expr: {
        $eq: [
          { $ifNull: ["$enrolledCount", 0] },
          0
        ]
      }
    });

    if (!schedule) {
      const exists = await Schedule.exists({
        _id: req.params.id
      });

      if (!exists) {
        return res.status(404).json({
          message: "Batch not found"
        });
      }

      return res.status(400).json({
        message: "Cannot delete this batch because students are already enrolled"
      });
    }

    res.status(200).json({
      message: "Batch deleted successfully"
    });
  } catch (error) {
    console.error("Delete Schedule Error:", error);

    res.status(500).json({
      message: "Failed to delete batch",
      error: error.message
    });
  }
};




exports.getMySchedule = async (req, res) => {
  try {
    
    if (req.user.role !== "student") {
      return res.status(403).json({
        message: "Only students can access their personal schedule"
      });
    }

    
    if (req.user.assignmentStatus !== "approved") {
      return res.status(200).json({
        assigned: false,
        message: "Your registration is waiting for admin approval."
      });
    }

   
    if (!req.user.batchId) {
      return res.status(200).json({
        assigned: false,
        message: "No batch has been assigned yet."
      });
    }

    
    const schedule = await Schedule.findById(req.user.batchId)
      .populate("courseId", "name duration status");

    if (!schedule) {
      return res.status(404).json({
        assigned: false,
        message: "Assigned batch not found."
      });
    }

    res.status(200).json({
      assigned: true,
      schedule
    });

  } catch (error) {
    console.error("Student Schedule Error:", error);

    res.status(500).json({
      message: "Failed to fetch your schedule",
      error: error.message
    });
  }
};

