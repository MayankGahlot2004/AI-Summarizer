const multer = require("multer");
const fs = require("fs");
const path = require("path");
const { getGeminiSummaryFromPDF } = require("../utils/geminiClient");
const { saveAsText, saveAsPDF } = require("../utils/saveSummary");
const Summary = require("../models/Summary");

const uploadsDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const upload = multer({
  dest: uploadsDir,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== "application/pdf") {
      return cb(new Error("Only PDF files are allowed."));
    }
    cb(null, true);
  },
});

// Wraps multer so file-validation errors return clean JSON instead of crashing.
const uploadSingle = (req, res, next) => {
  upload.single("pdf")(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ error: "File is too large. Max size is 15MB." });
      }
      return res.status(400).json({ error: err.message });
    } else if (err) {
      return res.status(400).json({ error: err.message });
    }
    next();
  });
};

const pdfSummary = [
  uploadSingle,
  async (req, res) => {
    let tempFilePath;
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No PDF file was uploaded." });
      }
      tempFilePath = req.file.path;

      const pdfBuffer = fs.readFileSync(tempFilePath);
      const summary = await getGeminiSummaryFromPDF(pdfBuffer);

      const newSummary = new Summary({
        text: summary,
        userId: req.user.id,
        fileName: req.file.originalname,
      });
      await newSummary.save();

      const wordCount = summary.split(/\s+/).filter(Boolean).length;
      const wordsPerMinute = 200;
      const readingTimeInSeconds = Math.ceil((wordCount / wordsPerMinute) * 60);

      res.json({
        summary,
        wordCount,
        estimatedReadingTime: `${readingTimeInSeconds} sec`,
        summaryId: newSummary._id,
        createdAt: newSummary.createdAt,
        fileName: newSummary.fileName,
      });
    } catch (error) {
      console.error("Gemini PDF summarization error:", error.message);
      res.status(500).json({ error: "Failed to summarize the PDF. Please try again." });
    } finally {
      // Always clean up the temp upload, success or failure.
      if (tempFilePath && fs.existsSync(tempFilePath)) {
        fs.unlink(tempFilePath, () => {});
      }
    }
  },
];

const getHistory = async (req, res) => {
  try {
    const summaries = await Summary.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .select("_id text fileName createdAt");

    res.json({ summaries });
  } catch (error) {
    console.error("Fetch history error:", error.message);
    res.status(500).json({ error: "Failed to fetch history." });
  }
};

const downloadSummary = async (req, res) => {
  const { summary, format, summaryId } = req.body;
  let text = summary;

  try {
    // Prefer looking the summary up by id + owner so users can only download their own data.
    if (summaryId) {
      const record = await Summary.findOne({ _id: summaryId, userId: req.user.id });
      if (!record) {
        return res.status(404).json({ error: "Summary not found." });
      }
      text = record.text;
    }

    if (!text || !format) {
      return res.status(400).json({ error: "Summary and format are required." });
    }

    const fileName = `summary-${Date.now()}`;
    let filePath;

    if (format === "pdf") {
      filePath = await saveAsPDF(text, fileName);
    } else if (format === "txt") {
      filePath = saveAsText(text, fileName);
    } else {
      return res.status(400).json({ error: "Unsupported file format." });
    }

    res.download(filePath, (err) => {
      // Clean up the generated file after it's sent (or if sending failed).
      fs.unlink(filePath, () => {});
      if (err && !res.headersSent) {
        res.status(500).json({ error: "Failed to send the file." });
      }
    });
  } catch (error) {
    console.error("Download failed:", error.message);
    res.status(500).json({ error: "Failed to generate download." });
  }
};

module.exports = { pdfSummary, downloadSummary, getHistory };
