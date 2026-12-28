"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { Mic } from "lucide-react";
import { useApp } from "@/components/AppProvider";

const FloatingAssistantPanel = dynamic(
  () => import("@/components/FloatingAssistantPanel"),
  { ssr: false }
);

export function FloatingAssistant() {
  const { t } = useApp();
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-5 right-5 z-50 gc-hide-when-simplified">
      {open ? (
        <FloatingAssistantPanel onClose={() => setOpen(false)} />
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t.nav.assistant}
          title={t.nav.assistant}
          className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#0F2744] text-white shadow-lg hover:bg-[#16365D] transition cursor-pointer"
        >
          <Mic className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
