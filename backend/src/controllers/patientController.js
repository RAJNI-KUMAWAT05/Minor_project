const asyncHandler = require("express-async-handler");
const Patient = require("../models/Patient");
const Settings = require("../models/Settings");
const Alert = require("../models/Alert");
const evaluateStatus = require("../utils/evaluateStatus");  // MUST EXIST!

/* -------------------------
   CREATE PATIENT
------------------------- */
const createPatient = asyncHandler(async (req, res) => {
  const {
    name,
    age,
    gender,
    phone,
    address,
    bed,
    ward,
    heartRate,
    spo2,
    bloodPressure,
    temperature,
    medicalHistory,
  } = req.body;

  const contact = phone;
  const bp = bloodPressure || "";
  const temp = temperature;

  // Parse BP safely
  let bpSystolic = null,
    bpDiastolic = null;

  if (bp && typeof bp === "string" && bp.includes("/")) {
    const parts = bp.split("/");
    bpSystolic = Number(parts[0]);
    bpDiastolic = Number(parts[1]);
  }

  // Fetch settings (safe even if null)
  const settings = (await Settings.findOne()) || {};

  // SAFE STATUS EVALUATION
  let status = "normal";
  try {
    status = evaluateStatus(
      { heartRate, spo2, bp, temp },
      settings
    );
  } catch (err) {
    console.warn("Error in evaluateStatus:", err);
  }

  const patient = await Patient.create({
    name,
    age,
    gender,
    contact,
    address,
    bed,
    ward,
    status,
    heartRate,
    spo2,
    bp,
    temp,
    medicalHistory,
    vitals: [
      {
        timestamp: new Date(),
        heartRate,
        spo2,
        bpSystolic,
        bpDiastolic,
        temp,
      },
    ],
  });

  res.status(201).json(patient);
});

/* -------------------------
   LIST PATIENTS
------------------------- */
const getPatients = asyncHandler(async (req, res) => {
  const pageSize = Number(req.query.pageSize) || 50;
  const page = Number(req.query.page) || 1;
  const query = {};

  if (req.query.ward) query.ward = req.query.ward;
  if (req.query.status) query.status = req.query.status;

  if (req.query.search) {
    const s = req.query.search;
    query.$or = [
      { name: new RegExp(s, "i") },
      { bed: new RegExp(s, "i") },
      { deviceId: new RegExp(s, "i") },
    ];
  }

  const count = await Patient.countDocuments(query);
  const patients = await Patient.find(query)
    .sort({ updatedAt: -1 })
    .skip(pageSize * (page - 1))
    .limit(pageSize);

  res.json({
    patients,
    page,
    pages: Math.ceil(count / pageSize),
  });
});

/* -------------------------
   ADD VITALS (LIVE UPDATE)
------------------------- */
const addVitals = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) {
    res.status(404);
    throw new Error("Patient not found");
  }

  const vitals = req.body;

  // Push to history
  patient.vitals.push(vitals);

  // Update latest vitals
  patient.heartRate = vitals.heartRate ?? patient.heartRate;
  patient.spo2 = vitals.spo2 ?? patient.spo2;
  patient.temp = vitals.temp ?? patient.temp;
  if (vitals.bp) patient.bp = vitals.bp;

  const settings = (await Settings.findOne()) || {};

  // SAFE status evaluation
  let newStatus = patient.status;
  try {
    newStatus = evaluateStatus(
      {
        heartRate: patient.heartRate,
        spo2: patient.spo2,
        bp: patient.bp,
        temp: patient.temp,
      },
      settings
    );
  } catch (err) {
    console.warn("evaluateStatus error:", err);
  }

  patient.status = newStatus;

  // Create alert if status not normal
  let createdAlert = null;
  if (newStatus !== "normal") {
    try {
      createdAlert = await Alert.create({
        patient: patient._id,
        patientName: patient.name,
        severity: newStatus,
        message:
          newStatus === "critical"
            ? "Critical condition detected"
            : "Warning: Abnormal vitals",
        vitalsSnapshot: {
          heartRate: patient.heartRate,
          spo2: patient.spo2,
          bp: patient.bp,
          temp: patient.temp,
        },
        createdAt: new Date(),
      });

      createdAlert = await createdAlert.populate(
        "patient",
        "name bed ward age gender status heartRate spo2 bp temp"
      );

      const io = req.app.get("io");
      io.emit("new-alert", createdAlert);
    } catch (alertErr) {
      console.warn("Alert creation failed:", alertErr);
    }
  }

  await patient.save();

  res.json({
    message: "Vitals updated",
    status: newStatus,
    alert: createdAlert,
  });
});

/* -------------------------
   GET PATIENT
------------------------- */
const getPatientById = asyncHandler(async (req, res) => {
  const p = await Patient.findById(req.params.id);
  if (!p) {
    res.status(404);
    throw new Error("Patient not found");
  }
  res.json(p);
});

/* -------------------------
   UPDATE PATIENT MANUALLY
------------------------- */
const updatePatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) {
    res.status(404);
    throw new Error("Patient not found");
  }

  const updates = req.body;

  // Update basic fields safely
  Object.assign(patient, {
    name: updates.name ?? patient.name,
    age: updates.age ?? patient.age,
    gender: updates.gender ?? patient.gender,
    contact: updates.phone ?? patient.contact,
    address: updates.address ?? patient.address,
    bed: updates.bed ?? patient.bed,
    ward: updates.ward ?? patient.ward,
    medicalHistory: updates.medicalHistory ?? patient.medicalHistory,
    notes: updates.notes ?? patient.notes,
    doctorInstructions:
      updates.doctorInstructions ?? patient.doctorInstructions,
  });

  // Update vitals safely
  if (updates.heartRate) patient.heartRate = updates.heartRate;
  if (updates.spo2) patient.spo2 = updates.spo2;
  if (updates.bloodPressure) patient.bp = updates.bloodPressure;
  if (updates.temperature) patient.temp = updates.temperature;

  // Recalculate status safely
  const settings = (await Settings.findOne()) || {};
  try {
    patient.status = evaluateStatus(
      {
        heartRate: patient.heartRate,
        spo2: patient.spo2,
        bp: patient.bp,
        temp: patient.temp,
      },
      settings
    );
  } catch (err) {
    console.warn("evaluateStatus error:", err);
  }

  await patient.save();
  res.json(patient);
});

/* -------------------------
   DELETE PATIENT
------------------------- */
const deletePatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) {
    res.status(404);
    throw new Error("Patient not found");
  }

  await Patient.findByIdAndDelete(req.params.id);
  res.json({ message: "Patient removed" });
});


// Summary of patients 
const getPatientSummary = asyncHandler(async (req, res) => {
  const patientId = req.params.id;

  const patient = await Patient.findById(patientId);
  if (!patient) {
    res.status(404);
    throw new Error("Patient not found");
  }

  // last 3 days window
  const now = new Date();
  const since = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);

  // Filter vitals within time window
  const recentVitals = (patient.vitals || []).filter(
    (v) => v.timestamp && new Date(v.timestamp) >= since
  );

  // Helper to compute min/max/avg/latest
  const computeStats = (arr, key) => {
    if (!arr.length) return null;

    const values = arr
      .map((v) => Number(v[key]))
      .filter((n) => !Number.isNaN(n));

    if (!values.length) return null;

    const sum = values.reduce((a, b) => a + b, 0);
    const avg = sum / values.length;

    return {
      min: Math.min(...values),
      max: Math.max(...values),
      avg: Number(avg.toFixed(1)),
      latest: values[values.length - 1],
    };
  };

  const hrStats = computeStats(recentVitals, "heartRate");
  const spo2Stats = computeStats(recentVitals, "spo2");
  const tempStats = computeStats(recentVitals, "temp");

  // Alerts in last 3 days
  const alerts = await Alert.find({
    patient: patientId,
    createdAt: { $gte: since },
  }).sort({ createdAt: -1 });

  const totalAlerts = alerts.length;
  const bySeverity = alerts.reduce(
    (acc, a) => {
      acc[a.severity] = (acc[a.severity] || 0) + 1;
      return acc;
    },
    { critical: 0, warning: 0, normal: 0 }
  );

  res.json({
    timeWindow: {
      from: since,
      to: now,
    },
    currentStatus: patient.status,
    vitalsSummary: {
      heartRate: hrStats,
      spo2: spo2Stats,
      temperature: tempStats,
      latestBP: patient.bp || null,
    },
    alertsSummary: {
      total: totalAlerts,
      bySeverity,
      recentAlerts: alerts.slice(0, 5).map((a) => ({
        id: a._id,
        severity: a.severity,
        message: a.message,
        createdAt: a.createdAt,
      })),
    },
    doctorFeedback: {
      notes: patient.notes || "",
      instructions: patient.doctorInstructions || "",
      lastUpdated: patient.updatedAt,
    },
  });
});



/* -------------------------
   EXPORTS
------------------------- */
module.exports = {
  createPatient,
  getPatients,
  getPatientById,
  addVitals,
  deletePatient,
  updatePatient,
  getPatientSummary,
};
