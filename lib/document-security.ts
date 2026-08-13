export type MalwareScanStatus = "pending" | "clean" | "rejected" | "infected" | "failed" | "timed_out";

export function documentDownloadDecision(status: string | null | undefined) {
  if (status === "clean") return { allowed: true as const, status: 200 };
  if (status === "infected" || status === "rejected") {
    return { allowed: false as const, status: 423, code: "scan_rejected", message: "This upload was rejected by security review." };
  }
  if (status === "failed") {
    return { allowed: false as const, status: 423, code: "scan_failed", message: "This document remains quarantined because its malware scan failed." };
  }
  if (status === "timed_out") {
    return { allowed: false as const, status: 423, code: "scan_timed_out", message: "This document remains quarantined because its malware scan timed out." };
  }
  return { allowed: false as const, status: 423, code: "scan_pending", message: "This document is quarantined until its malware scan is complete." };
}
