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

const VALID_PAGE_ACCESS_KEYS = new Set(ALL_PAGE_ACCESS_KEYS);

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
