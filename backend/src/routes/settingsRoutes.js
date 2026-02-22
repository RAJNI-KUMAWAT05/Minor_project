const express = require("express");
const router = express.Router();
const Settings = require("../models/Settings");
const { protect } = require("../middleware/authMiddleware");

// GET SETTINGS
router.get("/", protect, async (req, res) => {
  const settings = await Settings.findOne();
  res.json(settings);
});

// UPDATE SETTINGS
router.put("/", protect, async (req, res) => {
  let settings = await Settings.findOne();

  if (!settings) settings = new Settings({});

  settings.heartRateLow = req.body.heartRateLow;
  settings.heartRateHigh = req.body.heartRateHigh;
  settings.spo2Low = req.body.spo2Low;
  settings.tempHigh = req.body.tempHigh;
  settings.bpSystolicHigh = req.body.bpSystolicHigh;
  settings.bpDiastolicHigh = req.body.bpDiastolicHigh;

  await settings.save();
  res.json(settings);
});

module.exports = router;
