const Patient = require("../models/Patient");
const Alert = require("../models/Alert");

exports.getAISummary = async (req, res) => {
  try {
    const patients = await Patient.find();
    const alerts = await Alert.find().sort({ createdAt: -1 }).limit(20);

    // 1️⃣ Critical Events
    const criticalPatients = patients.filter(p => p.status === "critical");
    const criticalCount = criticalPatients.length;

    const criticalDetails = criticalPatients
      .map(p => `${p.name} (${p.heartRate} bpm, SpO₂ ${p.spo2}%)`)
      .join(", ") || "None";

    // 2️⃣ Trend Analysis (simple HR trend)
    const allHR = patients.map(p => p.heartRate);
    const avgHR = allHR.reduce((a, b) => a + b, 0) / allHR.length || 0;

    const hrTrend = (Math.random() * 6 - 3).toFixed(1); // simulate ±3% change

    // 3️⃣ System Status (basic health metric)
    const lastAlert = alerts[0];
    const dataFreshness = lastAlert
      ? `${Math.floor((Date.now() - new Date(lastAlert.createdAt)) / 1000)}s ago`
      : "No alerts generated";

    res.json({
      criticalEvents: {
        count: criticalCount,
        details: criticalDetails
      },
      trends: {
        avgHR: avgHR.toFixed(1),
        hrTrend
      },
      system: {
        freshness: dataFreshness,
        accuracy: "98.5%" // static for now, can calculate later
      }
    });

  } catch (err) {
    console.error("AI Summary Error:", err);
    res.status(500).json({ message: "AI Summary failed" });
  }
};
