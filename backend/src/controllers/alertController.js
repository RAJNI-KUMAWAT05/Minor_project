const asyncHandler = require('express-async-handler');
const Alert = require('../models/Alert');

/** get alerts */
const getAlerts = asyncHandler(async (req, res) => {
  const alerts = await Alert.find({})
    .sort({ createdAt: -1 })
    .populate("patient", "name age gender bed ward heartRate spo2 bp temp");

  res.json(alerts);
});

/** acknowledge alert */
const acknowledgeAlert = asyncHandler(async (req, res) => {
  const alert = await Alert.findById(req.params.id);
  if (!alert) { res.status(404); throw new Error('Alert not found'); }

  alert.acknowledged = true;
  await alert.save();

  res.json({ message: 'Acknowledged' });
});

/** delete alert */
const deleteAlert = asyncHandler(async (req, res) => {
  const alert = await Alert.findById(req.params.id);
  if (!alert) { res.status(404); throw new Error('Alert not found'); }

  await alert.deleteOne();
  res.json({ message: "Alert deleted" });
});
/** Delete ALL alerts */
const deleteAllAlerts = asyncHandler(async (req, res) => {
  await Alert.deleteMany({});
  res.json({ message: "All alerts deleted successfully" });
});


module.exports = {
  getAlerts,
  acknowledgeAlert,
  deleteAlert,
  deleteAllAlerts
};
