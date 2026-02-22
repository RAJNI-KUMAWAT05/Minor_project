const mongoose = require('mongoose');

const vitalsSchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now },
  heartRate: Number,
  spo2: Number,
  bpSystolic: Number,
  bpDiastolic: Number,
  temp: Number,
  ecgSnippet: { type: Object }
}, { _id: false });

const patientSchema = new mongoose.Schema({
  // BASIC INFO
  name: { type: String, required: true },
  age: Number,
  gender: String,

  // CONTACT DETAILS
  contact: String,  // from phone
  address: { type: String, default: "" },

  // BED / WARD DETAILS
  bed: { type: String, default: "" },
  ward: { type: String, default: "" },

  // PATIENT STATUS
  status: {
    type: String,
    enum: ['normal', 'warning', 'critical'],
    default: 'normal'
  },

  // CURRENT VITALS (latest)
  heartRate: Number,
  spo2: Number,
  bp: String,   // from bloodPressure
  temp: Number, // from temperature

  // DEVICE ID
  deviceId: { type: String, index: true, sparse: true },

  // VITALS HISTORY
  vitals: [vitalsSchema],

  // EXTRA METADATA
  metadata: { type: Object },

  // HEALTH FIELDS
  medicalHistory: { type: String, default: "" },
  notes: { type: String, default: "" },
  doctorInstructions: { type: String, default: "" }

}, { timestamps: true });

module.exports = mongoose.model('Patient', patientSchema);
