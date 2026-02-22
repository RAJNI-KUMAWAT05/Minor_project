const express = require("express");
const router = express.Router();
const { getAISummary } = require("../controllers/aiController");

router.get("/", getAISummary);

module.exports = router;
