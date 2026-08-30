"use client";
import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError, Summary } from "@/lib/api";
import type { ActiveSummary } from "@/component/summaryPanel";

type Props = {
  onSelectSummary?: (summary: ActiveSummary) => void;
  refreshKey?: number;
};

const Sidebar = ({ onSelectSummary, refreshKey }: Props) => {
  const router = useRouter();
  const [summaries, setSummaries] = useState<Summary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.getHistory();
      setSummaries(data.summaries);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load history.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory, refreshKey]);

  const handleLogout = () => {
    api.logout();
    router.push("/login");
  };

  const user = api.currentUser();

  return (
    <div className="bg-blue-300 p-6 h-full flex flex-col">
      <div>
        {user && (
          <p className="text-sm text-blue-900 mb-3 truncate">
            Signed in as <span className="font-semibold">{user.name}</span>
          </p>
        )}
        <button
          onClick={handleLogout}
          className="bg-blue-900 text-white px-4 py-2 rounded hover:bg-red-700 text-sm w-full"
        >
          Log out
        </button>
      </div>

      <div className="flex-1 pt-8 overflow-y-auto">
        <h2 className="text-lg font-semibold mb-3 text-center">History</h2>

        {loading && <p className="text-gray-700 text-center text-sm">Loading...</p>}
        {error && <p className="text-red-700 text-center text-sm">{error}</p>}
        {!loading && !error && summaries.length === 0 && (
          <p className="text-gray-600 text-center text-sm">No history yet.</p>
        )}

        <ul className="space-y-2">
          {summaries.map((s) => (
            <li key={s._id}>
              <button
                onClick={() =>
                  onSelectSummary &&
                  onSelectSummary({
                    summaryId: s._id,
                    summary: s.text,
                    fileName: s.fileName,
                  })
                }
                className="w-full text-left bg-white/70 hover:bg-white rounded p-2 text-sm"
              >
                <p className="font-medium truncate">
                  {s.fileName || "Summary"}
                </p>
                <p className="text-xs text-gray-600">
                  {new Date(s.createdAt).toLocaleString()}
                </p>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default Sidebar;
