const express = require("express");
const router = express.Router();

const {
  getSchedules,
  getMySchedule,
  createSchedule,
  updateSchedule,
  deleteSchedule
} = require("../controllers/scheduleController");

const { protect } = require("../middleware/authMiddleware");
const { verifyAdmin } = require("../middleware/adminMiddleware");


router.get("/", getSchedules);
router.get("/my-schedule", protect, getMySchedule);

router.post("/", verifyAdmin, createSchedule);
router.put("/:id", verifyAdmin, updateSchedule);
router.delete("/:id", verifyAdmin, deleteSchedule);

module.exports = router;