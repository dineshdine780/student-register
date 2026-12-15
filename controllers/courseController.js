const Course = require("../models/Course");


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


const createCourse = async (req, res) => {
  try {
    const { name, description, duration } = req.body;

    if (!name || !duration) {
      return res.status(400).json({
        message: "Course name and duration are required"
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
      duration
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


const updateCourse = async (req, res) => {
  try {
    const { name, description, duration, status } = req.body;

    const course = await Course.findByIdAndUpdate(
      req.params.id,
      { name, description, duration, status },
      { new: true, runValidators: true }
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