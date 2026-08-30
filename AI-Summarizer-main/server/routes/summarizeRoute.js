const express = require("express");
const router = express.Router();
const authMiddleware = require("../middleware/authMiddleware");
const { pdfSummary, downloadSummary, getHistory } = require("../controllers/summarizationController.js");

router.post("/uploadpdf", authMiddleware, pdfSummary);
router.get("/history", authMiddleware, getHistory);
router.post("/download-summary", authMiddleware, downloadSummary);

module.exports = router;
