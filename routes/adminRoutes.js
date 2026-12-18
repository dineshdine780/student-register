
const express = require("express");
const router = express.Router();

const {
  getDashboardStats,
  getAllStudents,
  assignStudent,
  updateStudent,
  deleteStudent,
  setStudentFee
} = require("../controllers/adminController");

const { verifyAdmin } = require("../middleware/adminMiddleware");

router.get("/stats", verifyAdmin, getDashboardStats);

router.get("/students", verifyAdmin, getAllStudents);

router.put("/students/:id/assign", verifyAdmin, assignStudent);

router.put("/students/:id", verifyAdmin, updateStudent);

router.put("/students/:id/fee", verifyAdmin, setStudentFee);

router.delete("/students/:id", verifyAdmin, deleteStudent);

module.exports = router;
