
const express = require("express");
const router = express.Router();

const {
  getDashboardStats,
  getAllStudents,
  assignStudent,
  updateStudent,
  deleteStudent,
  setEnrollmentFee,
  getStudentEnrollmentHistory,
  getAllBatches,
  getBatchStudents
} = require("../controllers/adminController");

const { verifyAdmin } = require("../middleware/adminMiddleware");

router.get("/stats", verifyAdmin, getDashboardStats);

router.get("/students", verifyAdmin, getAllStudents);

router.put("/students/:id/assign", verifyAdmin, assignStudent);

router.put("/students/:id", verifyAdmin, updateStudent);

router.put("/enrollments/:id/fee", verifyAdmin, setEnrollmentFee);

router.delete("/students/:id", verifyAdmin, deleteStudent);

router.get("/students/:id/enrollments", verifyAdmin, getStudentEnrollmentHistory);

router.get("/batches", verifyAdmin, getAllBatches);

router.get("/batches/:id/students", verifyAdmin, getBatchStudents);

module.exports = router;
