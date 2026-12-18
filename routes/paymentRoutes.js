
const express = require("express");
const router = express.Router();

const {
  addPayment,
  getStudentPayments
} = require("../controllers/paymentController");

const { verifyAdmin } = require("../middleware/adminMiddleware");


router.post(
  "/:id",
  verifyAdmin,
  addPayment
);


router.get(
  "/:id",
  verifyAdmin,
  getStudentPayments
);

module.exports = router;
