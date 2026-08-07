"use client";

export default function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3, 4].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-2xl border bg-white p-6"
        >
          <div className="mb-4 h-6 w-56 rounded bg-slate-200" />

          <div className="mb-6 h-4 w-80 rounded bg-slate-100" />

          <div className="flex justify-between">

            <div className="space-y-2">

              <div className="h-4 w-40 rounded bg-slate-100" />

              <div className="h-4 w-28 rounded bg-slate-100" />

            </div>

            <div className="space-y-3">

              <div className="h-8 w-28 rounded bg-slate-200" />

              <div className="h-10 w-32 rounded bg-slate-300" />

            </div>

          </div>

        </div>
      ))}
    </div>
  );
}