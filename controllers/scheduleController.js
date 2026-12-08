
const Schedule = require("../models/Schedule");

// GET ALL SCHEDULES
exports.getSchedules = async (req, res) => {
  try {
    const schedules = await Schedule.find().sort({
      createdAt: -1
    });

    res.status(200).json(schedules);

  } catch (error) {
    console.error("Schedule Error:", error);

    res.status(500).json({
      error: "Failed to fetch schedules"
    });
  }
};




// CREATE NEW SCHEDULE
exports.createSchedule = async (req, res) => {
  try {
    const {
      batch1,
      course1,
      startdate,
      enddate,
      time,
      instruct
    } = req.body;

    const schedule = await Schedule.create({
      batch1,
      course1,
      startdate,
      enddate,
      time,
      instruct
    });

    res.status(201).json({
      message: "Schedule created successfully",
      schedule
    });

  } catch (error) {
    console.error("Create Schedule Error:", error);

    res.status(500).json({
      error: "Failed to create schedule"
    });
  }
};
