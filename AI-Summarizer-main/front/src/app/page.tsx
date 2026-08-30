"use client";
import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUploadDemo } from "@/component/fileUpload";
import Sidebar from "@/component/sidebar";
import SummaryPanel, { ActiveSummary } from "@/component/summaryPanel";
import { api } from "@/lib/api";

const Page = () => {
  const router = useRouter();
  const [checkedAuth, setCheckedAuth] = useState(false);
  const [activeSummary, setActiveSummary] = useState<ActiveSummary | null>(
    null
  );
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!api.isAuthenticated()) {
      router.replace("/login");
    } else {
      setCheckedAuth(true);
    }
  }, [router]);

  if (!checkedAuth) {
    return (
      <div className="w-screen h-screen flex items-center justify-center bg-blue-200">
        <p className="text-blue-900">Loading...</p>
      </div>
    );
  }

  return (
    <div>
      <main className="w-screen h-screen bg-blue-200 flex flex-col md:flex-row">
        <div className="bg-amber-300 h-screen md:w-2/6 w-full p-7 overflow-y-auto">
          <h1 className="text-xl font-bold mb-4">PDF Summarizer</h1>
          <Sidebar
            onSelectSummary={setActiveSummary}
            refreshKey={refreshKey}
          />
        </div>
        <div className="h-screen md:w-2/3 w-full overflow-y-auto">
          <div className="p-3">
            <FileUploadDemo
              onResult={(result) => {
                setActiveSummary(result);
                setRefreshKey((k) => k + 1);
              }}
            />
            <SummaryPanel active={activeSummary} />
          </div>
        </div>
      </main>
    </div>
  );
};

export default Page;
