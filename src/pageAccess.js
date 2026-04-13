export const PAGE_ACCESS_OPTIONS = [
  { key: "users", label: "Users" },
  { key: "camera", label: "Camera" },
  { key: "camera_group", label: "Camera group" },
  { key: "user_activities", label: "User Activities" },
  { key: "health_monitoring", label: "Health Monitoring" },
  { key: "live_stream", label: "Live Stream" },
  { key: "replay", label: "Replay" },
  { key: "events", label: "Events" },
  { key: "reports", label: "Reports" },
];

export const ALL_PAGE_ACCESS_KEYS = PAGE_ACCESS_OPTIONS.map(({ key }) => key);
export const PTZ_ACCESS_KEY = "ptz";
export const PTZ_DENY_KEY = "no_ptz";
const HIDDEN_PAGE_ACCESS_KEYS = [PTZ_ACCESS_KEY, PTZ_DENY_KEY];

const VALID_PAGE_ACCESS_KEYS = new Set([
  ...ALL_PAGE_ACCESS_KEYS,
  ...HIDDEN_PAGE_ACCESS_KEYS,
]);

export function normalizePageAccess(pageAccess) {
  const rawValues = Array.isArray(pageAccess)
    ? pageAccess
    : typeof pageAccess === "string"
      ? pageAccess.split(",")
      : [];

  return Array.from(
    new Set(
      rawValues
        .map((value) => (value || "").toString().trim())
        .filter((value) => VALID_PAGE_ACCESS_KEYS.has(value))
    )
  );
}

export function serializePageAccess(pageAccess) {
  return normalizePageAccess(pageAccess).join(",");
}

export function getVisiblePageAccess(pageAccess) {
  return normalizePageAccess(pageAccess).filter(
    (value) => !HIDDEN_PAGE_ACCESS_KEYS.includes(value)
  );
}

export function isPtzAccessEnabled(pageAccess) {
  const normalized = normalizePageAccess(pageAccess);

  if (normalized.includes(PTZ_DENY_KEY)) {
    return false;
  }

  if (normalized.includes(PTZ_ACCESS_KEY)) {
    return true;
  }

  // Legacy users without an explicit PTZ marker keep existing live-stream behavior.
  return normalized.includes("live_stream");
}

export function applyPtzAccessFlag(pageAccess, enabled) {
  const base = getVisiblePageAccess(pageAccess);
  return [...base, enabled ? PTZ_ACCESS_KEY : PTZ_DENY_KEY];
}
