const express = require('express');
const router = express.Router();
const {
  createPatient, getPatients, getPatientById, addVitals, addVitalsByDevice, deletePatient,updatePatient,getPatientSummary,
} = require('../controllers/patientController');
const { protect, admin } = require('../middleware/authMiddleware');

// public or protected depending on your device security decision:
// - If devices cannot hold tokens, use device endpoint: POST /api/devices/:deviceId/vitals (public, add some device token validation later)
// - If you want devices to authenticate, place protect middleware on vitals routes.

router.route('/')
  .get(protect, getPatients)
  .post(protect, createPatient);

router.route('/:id')
  .get(protect, getPatientById)
  .put(protect, updatePatient)   // ✅ ADD THIS
  .delete(protect, admin, deletePatient);

// Patient health summary (last 2–3 days)
router.route('/:id/summary')
  .get(protect, getPatientSummary);


router.route('/:id/vitals')
  .post(addVitals); // device posts directly or change to 'protect' if required

//router.route('/device/:deviceId/vitals')
  //.post(addVitalsByDevice);

 

module.exports = router;
