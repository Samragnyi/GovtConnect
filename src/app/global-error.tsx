"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex items-center justify-center bg-[#F7FAFC] px-4 text-[#0F2744]">
        <div className="max-w-md w-full rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm">
          <h2 className="text-xl font-bold text-[#0F2744]">
            Service temporarily unavailable
          </h2>
          <p className="mt-2 text-sm text-[#4A607A]">
            Please reload the page to try again.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 rounded-lg bg-[#1A56DB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors"
          >
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
