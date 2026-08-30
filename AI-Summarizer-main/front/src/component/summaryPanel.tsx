"use client";
import React, { useState } from "react";
import { api, ApiError } from "@/lib/api";

export type ActiveSummary = {
  summaryId: string;
  summary: string;
  fileName?: string;
  wordCount?: number;
  estimatedReadingTime?: string;
};

const SummaryPanel = ({ active }: { active: ActiveSummary | null }) => {
  const [downloading, setDownloading] = useState<"pdf" | "txt" | null>(null);
  const [error, setError] = useState("");

  if (!active) return null;

  const handleDownload = async (format: "pdf" | "txt") => {
    setError("");
    setDownloading(format);
    try {
      await api.downloadSummary(format, { summaryId: active.summaryId });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Download failed.");
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6 space-y-4 mt-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="text-lg font-semibold">
          Summary {active.fileName ? `— ${active.fileName}` : ""}
        </h3>
        {(active.wordCount || active.estimatedReadingTime) && (
          <span className="text-sm text-gray-500">
            {active.wordCount ? `${active.wordCount} words` : ""}
            {active.wordCount && active.estimatedReadingTime ? " · " : ""}
            {active.estimatedReadingTime
              ? `${active.estimatedReadingTime} read`
              : ""}
          </span>
        )}
      </div>

      <pre className="whitespace-pre-wrap font-sans text-sm text-gray-800 max-h-96 overflow-y-auto">
        {active.summary}
      </pre>

      {error && <p className="text-red-600 text-sm">{error}</p>}

      <div className="flex gap-3">
        <button
          onClick={() => handleDownload("txt")}
          disabled={downloading !== null}
          className="bg-blue-900 text-white px-4 py-2 rounded hover:bg-blue-800 disabled:opacity-50"
        >
          {downloading === "txt" ? "Preparing..." : "Download .txt"}
        </button>
        <button
          onClick={() => handleDownload("pdf")}
          disabled={downloading !== null}
          className="bg-blue-900 text-white px-4 py-2 rounded hover:bg-blue-800 disabled:opacity-50"
        >
          {downloading === "pdf" ? "Preparing..." : "Download .pdf"}
        </button>
      </div>
    </div>
  );
};

export default SummaryPanel;
