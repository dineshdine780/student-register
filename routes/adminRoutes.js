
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
  getBatchStudents,
  moveStudentToBatch,
  removeStudentFromBatch
} = require("../controllers/adminController");


const {
  sendStudentEmail
} = require("../controllers/emailController");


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

router.put("/enrollments/move", verifyAdmin, moveStudentToBatch);

router.put("/enrollments/remove", verifyAdmin, removeStudentFromBatch);



router.post("/email/student/:studentId", verifyAdmin, sendStudentEmail);



module.exports = router;


