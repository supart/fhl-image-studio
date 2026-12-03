export const FHL_BASE_URL = "https://www.007.team";
const retiredOrigin = "https://www.fhl.mom";

// Match complete official bases only: custom paths, ports and lookalike hosts
// must never be redirected to another service.
export function canonicalFHLBaseURL(base, migrateLegacy = false) {
  const candidate = base.trim().replace(/\/+$/, "").replace(/\/v1$/i, "").toLowerCase();
  return candidate === FHL_BASE_URL || (migrateLegacy && candidate === retiredOrigin)
    ? FHL_BASE_URL
    : base;
}
