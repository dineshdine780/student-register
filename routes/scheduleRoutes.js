const express = require("express");
const router = express.Router();

const {
  getSchedules,
  createSchedule,
  updateSchedule,
  deleteSchedule
} = require("../controllers/scheduleController");

const { verifyAdmin } = require("../middleware/adminMiddleware");


router.get("/", getSchedules);


router.post("/", verifyAdmin, createSchedule);
router.put("/:id", verifyAdmin, updateSchedule);
router.delete("/:id", verifyAdmin, deleteSchedule);

module.exports = router;