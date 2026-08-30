"use client";
import React, { useState } from "react";
import { FileUpload } from "@/components/ui/file-upload";
import { api, ApiError } from "@/lib/api";
import type { ActiveSummary } from "@/component/summaryPanel";

type Props = {
  onResult?: (result: ActiveSummary) => void;
};

export function FileUploadDemo({ onResult }: Props) {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");

  const handleUpload = async (file: File) => {
    setError("");
    setIsUploading(true);
    try {
      const data = await api.uploadPdf(file);
      onResult &&
        onResult({
          summaryId: data.summaryId,
          summary: data.summary,
          fileName: data.fileName,
          wordCount: data.wordCount,
          estimatedReadingTime: data.estimatedReadingTime,
        });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to summarize the PDF."
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-4">
      <div className="min-h-96 border border-dashed bg-background border-neutral-200 dark:border-neutral-800 rounded-lg">
        <FileUpload onSubmit={handleUpload} isUploading={isUploading} />
      </div>

      {error && (
        <p className="text-red-600 text-sm bg-red-50 rounded p-3">{error}</p>
      )}
    </div>
  );
}
