const Patient = require("./models/Patient");
const Alert = require("./models/Alert");
const Settings = require("./models/Settings");

// Track when each patient last got an alert
const lastAlertTime = {};

async function simulateVitals(io) {
  console.log("🔁 Realistic Vital Simulator Started...");

  setInterval(async () => {
    const patients = await Patient.find();

    for (const p of patients) {
      // NORMAL RANGE vitals (stable)
      const heartRate = Math.floor(Math.random() * (90 - 60) + 60);        // 60–90 bpm
      const spo2 = Math.floor(Math.random() * (99 - 95) + 95);             // 95–99%
      const temp = (Math.random() * (37 - 36.2) + 36.2).toFixed(1);        // 36.2–37°C
      const bpSys = Math.floor(Math.random() * (130 - 110) + 110);         // 110–130
      const bpDia = Math.floor(Math.random() * (85 - 70) + 70);            // 70–85
      const bp = `${bpSys}/${bpDia}`;

      // Update patient vitals
      p.heartRate = heartRate;
      p.spo2 = spo2;
      p.temp = temp;
      p.bp = bp;

      p.vitals.push({
        timestamp: new Date(),
        heartRate,
        spo2,
        bpSystolic: bpSys,
        bpDiastolic: bpDia,
        temp
      });

      await p.save();

      // ---- RANDOM ALERT LOGIC ----

      const now = Date.now();
      const last = lastAlertTime[p._id] || 0;
      const diff = now - last;

      // Generate alert only once every 1–2 minutes
      const randomTrigger = diff > (60000 + Math.random() * 60000); // 60s–120s

      if (!randomTrigger) continue; // Skip alert

      // Randomly pick 1 alert type to simulate real hospital behavior
      const alertType = Math.floor(Math.random() * 4);

      let severity = null;
      let message = null;

      switch (alertType) {
        case 0:
          severity = "warning";
          message = "Slight increase in heart rate detected";
          break;
        case 1:
          severity = "critical";
          message = "Oxygen saturation dropped suddenly";
          break;
        case 2:
          severity = "warning";
          message = "Temperature slightly elevated";
          break;
        case 3:
          severity = "critical";
          message = "Blood pressure abnormality detected";
          break;
      }

      // Create and send alert
      const newAlert = await Alert.create({
        patient: p._id,
        patientName: p.name,
        severity,
        message,
        vitalsSnapshot: {
          heartRate,
          spo2,
          bpSystolic: bpSys,
          bpDiastolic: bpDia,
          temp
        },
        createdAt: new Date()
      });

      const populated = await newAlert.populate(
        "patient",
        "name age gender bed ward bp heartRate spo2 temp"
      );

      io.emit("new-alert", populated);

      console.log("⚠️ AUTO ALERT:", message, "for", p.name);

      lastAlertTime[p._id] = now; // update cooldown timer
    }
  }, 5000); // run vitals update every 5 seconds
}

module.exports = simulateVitals;
