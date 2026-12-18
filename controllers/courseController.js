
const Course = require("../models/Course");

// GET ALL COURSES
const getCourses = async (req, res) => {
  try {
    const courses = await Course.find().sort({ createdAt: -1 });

    res.status(200).json(courses);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch courses",
      error: error.message
    });
  }
};

// CREATE COURSE
const createCourse = async (req, res) => {
  try {
    const {
      name,
      description,
      duration,
      fee
    } = req.body;

    const courseFee = Number(fee);

    if (!name || !duration) {
      return res.status(400).json({
        message: "Course name and duration are required"
      });
    }

    if (
      fee === undefined ||
      fee === "" ||
      !Number.isFinite(courseFee) ||
      courseFee < 0
    ) {
      return res.status(400).json({
        message: "Please enter a valid course fee"
      });
    }

    const existingCourse = await Course.findOne({
      name: name.trim()
    });

    if (existingCourse) {
      return res.status(400).json({
        message: "Course already exists"
      });
    }

    const course = await Course.create({
      name,
      description,
      duration,
      fee: courseFee
    });

    res.status(201).json({
      message: "Course created successfully",
      course
    });

  } catch (error) {
    res.status(500).json({
      message: "Failed to create course",
      error: error.message
    });
  }
};

// UPDATE COURSE
const updateCourse = async (req, res) => {
  try {
    const {
      name,
      description,
      duration,
      status,
      fee
    } = req.body;

    const courseFee = Number(fee);

    if (
      fee === undefined ||
      fee === "" ||
      !Number.isFinite(courseFee) ||
      courseFee < 0
    ) {
      return res.status(400).json({
        message: "Please enter a valid course fee"
      });
    }

    const course = await Course.findByIdAndUpdate(
      req.params.id,
      {
        name,
        description,
        duration,
        status,
        fee: courseFee
      },
      {
        returnDocument: "after",
        runValidators: true
      }
    );

    if (!course) {
      return res.status(404).json({
        message: "Course not found"
      });
    }

    res.status(200).json({
      message: "Course updated successfully",
      course
    });

  } catch (error) {
    res.status(500).json({
      message: "Failed to update course",
      error: error.message
    });
  }
};

// DELETE COURSE
const deleteCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        message: "Course not found"
      });
    }

    await course.deleteOne();

    res.status(200).json({
      message: "Course deleted successfully"
    });

  } catch (error) {
    res.status(500).json({
      message: "Failed to delete course",
      error: error.message
    });
  }
};

module.exports = {
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse
};
