"use client";

import { useEffect, useState } from "react";

const MESSAGES = {
  idle: "Copy link",
  copied: "Link copied",
  failed: "Copy it from the address bar",
};

export default function CopyLink() {
  const [state, setState] = useState<keyof typeof MESSAGES>("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 4000);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={copy}
        className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-ground px-4 py-2 text-sm font-medium transition-colors duration-200 hover:bg-line sm:text-base"
      >
        <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {state === "copied" ? (
            <path d="m4 10.5 4 4 8-9" />
          ) : (
            <path d="M8.5 11.5a3.5 3.5 0 0 0 5 0l2.5-2.5a3.5 3.5 0 0 0-5-5l-1 1M11.5 8.5a3.5 3.5 0 0 0-5 0L4 11a3.5 3.5 0 0 0 5 5l1-1" />
          )}
        </svg>
        {MESSAGES[state]}
      </button>
      <span role="status" className="sr-only">
        {state === "idle" ? "" : MESSAGES[state]}
      </span>
    </>
  );
}
