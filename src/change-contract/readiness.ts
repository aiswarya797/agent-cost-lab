export function collapseReadiness(policyResults = [], evidence = []) {
  if (policyResults.some((item) => item.status === "block")) {
    return {
      status: "block",
      reason: "One or more configured blocker policies failed."
    };
  }
  const missingEvidence = evidence.some((item) => item.status === "unknown" || (item.warnings || []).some((warning) => warning.includes("missing")));
  if (policyResults.some((item) => item.status === "warn") || missingEvidence) {
    return {
      status: "warn",
      reason: "Warnings or missing evidence remain for human review."
    };
  }
  return {
    status: "pass",
    reason: "No warning or blocker policies failed."
  };
}
