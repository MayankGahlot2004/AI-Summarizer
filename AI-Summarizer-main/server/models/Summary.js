const mongoose = require("mongoose");

const summarySchema = new mongoose.Schema({
  text: {
    type: String,
    required: true,
  },
  fileName: {
    type: String,
    default: "document.pdf",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
});

module.exports = mongoose.model("Summary", summarySchema);
