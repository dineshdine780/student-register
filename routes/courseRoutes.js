const express = require("express");
const router = express.Router();

const {
  getCourses,
  createCourse,
  updateCourse,
  deleteCourse
} = require("../controllers/courseController");

const { verifyAdmin } = require("../middleware/adminMiddleware");


router.get("/", getCourses);

router.post("/", verifyAdmin, createCourse);

router.put("/:id", verifyAdmin, updateCourse);

router.delete("/:id", verifyAdmin, deleteCourse);

module.exports = router;