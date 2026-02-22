const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");

const {
  getAlerts,
  acknowledgeAlert,
  deleteAlert,deleteAllAlerts
} = require("../controllers/alertController");

// GET all alerts
router.get("/", protect, getAlerts);

// Acknowledge alert
router.patch("/:id/ack", protect, acknowledgeAlert);

// Delete alert
router.delete("/:id", deleteAlert);

router.delete("/", deleteAllAlerts);

module.exports = router;
