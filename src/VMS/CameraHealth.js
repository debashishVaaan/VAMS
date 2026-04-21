import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePermission } from '../PermissionContext';
import {
  SYSTEM_HEALTH_UPDATE_TYPE,
  SystemCpuPanel,
  SystemStoragePanel,
  TabButton,
  createEmptySystemHealth,
  formatPercent,
  normalizeSystemHealthPayload,
} from './CameraHealthSystemPanels';

const HISTORY_LIMIT = 120;
const CAMERA_HEALTH_UPDATE_TYPE = 'CAMERA_HEALTH_UPDATE';

function withTrailingSlash(value = '') {
  if (!value) {
    return '';
  }
  return value.endsWith('/') ? value : `${value}/`;
}

function toFiniteNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function streamStatusValue(status) {
  if (status === 'running') return 100;
  if (status === 'stale') return 45;
  if (status === 'down') return 0;
  return null;
}

function formatPoint(point) {
  const ts = Number(point?.ts) || Date.now();
  return {
    ts,
    label: new Date(ts).toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    latencyMs: toFiniteNumber(point?.latencyMs),
    networkValue: toFiniteNumber(point?.networkValue),
    rtsp1Value: toFiniteNumber(point?.rtsp1Value),
    rtsp2Value: toFiniteNumber(point?.rtsp2Value),
  };
}

function buildSample(entry) {
  const ts = Number(entry?.sampleTs) || Date.now();
  return formatPoint({
    ts,
    latencyMs: entry?.latencyMs,
    networkValue:
      entry?.networkOnline === true ? 100 : entry?.networkOnline === false ? 0 : null,
    rtsp1Value: streamStatusValue(entry?.rtsp1Status),
    rtsp2Value: streamStatusValue(entry?.rtsp2Status),
  });
}

function mergeEntry(previous, raw) {
  const deviceName = (raw?.deviceName || raw?.device_name || previous?.deviceName || '').toString().trim();
  const previousNetworkOnline = previous?.networkOnline ?? null;
  const nextNetworkOnline =
    typeof raw?.networkOnline === 'boolean' ? raw.networkOnline : previousNetworkOnline;
  const previousRtsp1Status = previous?.rtsp1Status || 'unknown';
  const previousRtsp2Status = previous?.rtsp2Status || 'unknown';
  const nextRtsp1Status = raw?.rtsp1Status || previousRtsp1Status || 'unknown';
  const nextRtsp2Status = raw?.rtsp2Status || previousRtsp2Status || 'unknown';
  const eventTs = Number(raw?.sampleTs || raw?.networkCheckedAt || raw?.lastSeenAt) || Date.now();
  const historyFromPayload = Array.isArray(raw?.history)
    ? raw.history.map(formatPoint).slice(-HISTORY_LIMIT)
    : null;

  let history = historyFromPayload || previous?.history || [];
  if (!historyFromPayload && raw?.sampleTs) {
    const sample = buildSample(raw);
    if (history.length && history[history.length - 1]?.ts === sample.ts) {
      history = [...history.slice(0, -1), sample];
    } else {
      history = [...history, sample].slice(-HISTORY_LIMIT);
    }
  }

  return {
    deviceName,
    deviceId: raw?.deviceId ?? raw?.device_id ?? previous?.deviceId ?? null,
    ipAddress: (raw?.ipAddress || raw?.ip_address || previous?.ipAddress || '').toString().trim(),
    networkOnline: nextNetworkOnline,
    latencyMs:
      toFiniteNumber(raw?.latencyMs) !== null ? toFiniteNumber(raw?.latencyMs) : previous?.latencyMs ?? null,
    networkError: raw?.networkError ?? previous?.networkError ?? null,
    networkCheckedAt: raw?.networkCheckedAt ?? previous?.networkCheckedAt ?? null,
    lastSeenAt: raw?.lastSeenAt ?? previous?.lastSeenAt ?? null,
    rtsp1Status: nextRtsp1Status,
    rtsp2Status: nextRtsp2Status,
    rtsp1Running:
      typeof raw?.rtsp1Running === 'boolean' ? raw.rtsp1Running : previous?.rtsp1Running ?? false,
    rtsp2Running:
      typeof raw?.rtsp2Running === 'boolean' ? raw.rtsp2Running : previous?.rtsp2Running ?? false,
    rtsp1LastDataAt: raw?.rtsp1LastDataAt ?? previous?.rtsp1LastDataAt ?? null,
    rtsp2LastDataAt: raw?.rtsp2LastDataAt ?? previous?.rtsp2LastDataAt ?? null,
    rtsp1GapMs: raw?.rtsp1GapMs ?? previous?.rtsp1GapMs ?? null,
    rtsp2GapMs: raw?.rtsp2GapMs ?? previous?.rtsp2GapMs ?? null,
    sampleTs: raw?.sampleTs ?? previous?.sampleTs ?? null,
    history,
    networkLostAt:
      nextNetworkOnline !== true
        ? previousNetworkOnline === true || previous?.networkLostAt == null
          ? eventTs
          : previous.networkLostAt
        : null,
    rtsp1LostAt:
      nextRtsp1Status !== 'running'
        ? previousRtsp1Status === 'running' || previous?.rtsp1LostAt == null
          ? eventTs
          : previous.rtsp1LostAt
        : null,
    rtsp2LostAt:
      nextRtsp2Status !== 'running'
        ? previousRtsp2Status === 'running' || previous?.rtsp2LostAt == null
          ? eventTs
          : previous.rtsp2LostAt
        : null,
  };
}

function getStatusBadgeClass(status) {
  if (status === 'running') {
    return 'bg-emerald-100 text-emerald-700 border border-emerald-200';
  }
  if (status === 'stale') {
    return 'bg-amber-100 text-amber-700 border border-amber-200';
  }
  if (status === 'down') {
    return 'bg-rose-100 text-rose-700 border border-rose-200';
  }
  return 'bg-slate-100 text-slate-600 border border-slate-200';
}

function formatDateTime(value) {
  const ts = Number(value);
  if (!Number.isFinite(ts) || ts <= 0) {
    return '--';
  }
  return new Date(ts).toLocaleString('en-GB', {
    hour12: false,
  });
}

function normalizeIncidentTimestamp(value) {
  const ts = Number(value);
  return Number.isFinite(ts) && ts > 0 ? ts : Date.now();
}

function updateIncidentBucket(bucket, key, entry, isIssue, statusValue, timestampValue) {
  const timestamp = normalizeIncidentTimestamp(timestampValue);
  const previous = bucket[key];

  if (!isIssue) {
    if (!previous) {
      return;
    }

    bucket[key] = {
      ...previous,
      deviceName: entry.deviceName,
      ipAddress: entry.ipAddress,
      currentStatus: 'recovered',
      recoveredAt: previous.recoveredAt || timestamp,
      lastChangedAt: previous.recoveredAt ? previous.lastChangedAt : timestamp,
      isRecovered: true,
    };
    return;
  }

  if (!previous || previous.isRecovered) {
    bucket[key] = {
      deviceName: entry.deviceName,
      ipAddress: entry.ipAddress,
      lostAt: timestamp,
      recoveredAt: null,
      currentStatus: statusValue,
      lastChangedAt: timestamp,
      isRecovered: false,
    };
    return;
  }

  bucket[key] = {
    ...previous,
    deviceName: entry.deviceName,
    ipAddress: entry.ipAddress,
    currentStatus: statusValue,
    lastChangedAt: previous.currentStatus !== statusValue ? timestamp : previous.lastChangedAt,
    isRecovered: false,
    recoveredAt: null,
  };
}

function HealthTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) {
    return null;
  }

  const values = payload.reduce((acc, item) => {
    acc[item.dataKey] = item.value;
    return acc;
  }, {});

  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2 shadow-lg text-xs text-slate-700">
      <div className="font-semibold text-slate-900">{label}</div>
      <div>Network: {values.networkValue == null ? '--' : `${values.networkValue}%`}</div>
      <div>RTSP 1: {values.rtsp1Value == null ? '--' : `${values.rtsp1Value}%`}</div>
      <div>RTSP 2: {values.rtsp2Value == null ? '--' : `${values.rtsp2Value}%`}</div>
      <div>Latency: {values.latencyMs == null ? '--' : `${values.latencyMs} ms`}</div>
    </div>
  );
}

export default function CameraHealth() {
  const { onPermissionEvent } = usePermission();
  const [apiNode, setApiNode] = useState(() => localStorage.getItem('api_node') || '');
  const [activeTab, setActiveTab] = useState('cameras');
  const [search, setSearch] = useState('');
  const [entriesByName, setEntriesByName] = useState({});
  const [incidentHistory, setIncidentHistory] = useState({
    network: {},
    rtsp1: {},
    rtsp2: {},
  });
  const [systemHealth, setSystemHealth] = useState(() => createEmptySystemHealth());
  const [loading, setLoading] = useState(true);
  const [systemLoading, setSystemLoading] = useState(true);
  const [error, setError] = useState('');
  const [systemError, setSystemError] = useState('');
  const apiBase = withTrailingSlash(apiNode);

  useEffect(() => {
    const syncConfig = () => {
      setApiNode(localStorage.getItem('api_node') || '');
    };

    window.addEventListener('app:config-updated', syncConfig);
    return () => window.removeEventListener('app:config-updated', syncConfig);
  }, []);

  const applyUpdates = useCallback((updates = [], removed = []) => {
    setEntriesByName((previous) => {
      const next = { ...previous };

      removed.forEach((deviceName) => {
        delete next[deviceName];
      });

      updates.forEach((raw) => {
        const deviceName = (raw?.deviceName || raw?.device_name || '').toString().trim();
        if (!deviceName) {
          return;
        }
        next[deviceName] = mergeEntry(previous[deviceName], raw);
      });

      return next;
    });
  }, []);

  useEffect(() => {
    if (!apiBase) {
      setLoading(false);
      setError('Node API is not configured.');
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    axios
      .get(`${apiBase}camera-health`, {
        params: {
          includeHistory: 1,
        },
      })
      .then((response) => {
        if (cancelled) {
          return;
        }
        const next = {};
        const rows = Array.isArray(response?.data) ? response.data : [];
        rows.forEach((row) => {
          const deviceName = (row?.deviceName || '').toString().trim();
          if (!deviceName) {
            return;
          }
          next[deviceName] = mergeEntry(undefined, row);
        });
        setEntriesByName(next);
      })
      .catch((fetchError) => {
        if (cancelled) {
          return;
        }
        setError(fetchError?.message || 'Failed to load camera health.');
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [apiBase]);

  useEffect(() => {
    if (!apiBase) {
      setSystemLoading(false);
      setSystemError('Node API is not configured.');
      return undefined;
    }

    let cancelled = false;
    setSystemLoading(true);
    setSystemError('');

    axios
      .get(`${apiBase}system-health`)
      .then((response) => {
        if (cancelled) {
          return;
        }
        setSystemHealth(normalizeSystemHealthPayload(response?.data));
      })
      .catch((fetchError) => {
        if (!cancelled) {
          setSystemError(fetchError?.message || 'Failed to load system health.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setSystemLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [apiBase]);

  useEffect(() => {
    if (typeof onPermissionEvent !== 'function') {
      return undefined;
    }

    return onPermissionEvent((message) => {
      if (message?.type === CAMERA_HEALTH_UPDATE_TYPE) {
        applyUpdates(
          Array.isArray(message?.updates) ? message.updates : [],
          Array.isArray(message?.removed) ? message.removed : []
        );
      }

      if (message?.type === SYSTEM_HEALTH_UPDATE_TYPE) {
        setSystemHealth(normalizeSystemHealthPayload(message?.payload));
        setSystemLoading(false);
        setSystemError('');
      }
    });
  }, [applyUpdates, onPermissionEvent]);

  const entries = useMemo(() => {
    return Object.values(entriesByName).sort((left, right) => {
      const leftId = Number(left?.deviceId);
      const rightId = Number(right?.deviceId);
      if (Number.isFinite(leftId) && Number.isFinite(rightId) && leftId !== rightId) {
        return leftId - rightId;
      }
      return left.deviceName.localeCompare(right.deviceName);
    });
  }, [entriesByName]);

  useEffect(() => {
    setIncidentHistory((previous) => {
      const next = {
        network: { ...previous.network },
        rtsp1: { ...previous.rtsp1 },
        rtsp2: { ...previous.rtsp2 },
      };

      entries.forEach((entry) => {
        updateIncidentBucket(
          next.network,
          entry.deviceName,
          entry,
          entry.networkOnline !== true,
          entry.networkOnline === false ? 'offline' : 'unknown',
          entry.networkCheckedAt || entry.sampleTs
        );

        updateIncidentBucket(
          next.rtsp1,
          entry.deviceName,
          entry,
          entry.rtsp1Status !== 'running',
          entry.rtsp1Status,
          entry.rtsp1LastDataAt || entry.sampleTs
        );

        updateIncidentBucket(
          next.rtsp2,
          entry.deviceName,
          entry,
          entry.rtsp2Status !== 'running',
          entry.rtsp2Status,
          entry.rtsp2LastDataAt || entry.sampleTs
        );
      });

      return next;
    });
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return entries;
    }

    return entries.filter((entry) => {
      return (
        entry.deviceName.toLowerCase().includes(query) ||
        entry.ipAddress.toLowerCase().includes(query)
      );
    });
  }, [entries, search]);

  const summary = useMemo(() => {
    return entries.reduce(
      (acc, entry) => {
        if (entry.networkOnline === true) {
          acc.networkOnline += 1;
        } else if (entry.networkOnline === false) {
          acc.networkOffline += 1;
        } else {
          acc.networkUnknown += 1;
        }

        if (entry.rtsp1Status === 'running') acc.rtsp1Running += 1;
        if (entry.rtsp1Status === 'stale') acc.rtsp1Stale += 1;
        if (entry.rtsp1Status === 'down') acc.rtsp1Down += 1;

        if (entry.rtsp2Status === 'running') acc.rtsp2Running += 1;
        if (entry.rtsp2Status === 'stale') acc.rtsp2Stale += 1;
        if (entry.rtsp2Status === 'down') acc.rtsp2Down += 1;

        return acc;
      },
      {
        networkOnline: 0,
        networkOffline: 0,
        networkUnknown: 0,
        rtsp1Running: 0,
        rtsp1Stale: 0,
        rtsp1Down: 0,
        rtsp2Running: 0,
        rtsp2Stale: 0,
        rtsp2Down: 0,
      }
    );
  }, [entries]);

  const incidentSections = useMemo(() => {
    const sortIncidents = (bucket) =>
      Object.values(bucket || {}).sort((left, right) => {
        if ((right.lostAt || 0) !== (left.lostAt || 0)) {
          return (right.lostAt || 0) - (left.lostAt || 0);
        }
        return left.deviceName.localeCompare(right.deviceName);
      });

    return [
      { key: 'network', title: 'Network Loss', items: sortIncidents(incidentHistory.network) },
      { key: 'rtsp1', title: 'RTSP 1 Loss', items: sortIncidents(incidentHistory.rtsp1) },
      { key: 'rtsp2', title: 'RTSP 2 Loss', items: sortIncidents(incidentHistory.rtsp2) },
    ];
  }, [incidentHistory]);

  const storageDriveCount = Array.isArray(systemHealth.storage.drives)
    ? systemHealth.storage.drives.length
    : 0;
  const storageUsagePct = useMemo(() => {
    const drives = Array.isArray(systemHealth.storage.drives) ? systemHealth.storage.drives : [];
    const totals = drives.reduce(
      (acc, drive) => {
        acc.total += drive.totalBytes || 0;
        acc.used += drive.usedBytes || 0;
        return acc;
      },
      { total: 0, used: 0 }
    );
    if (!totals.total) {
      return null;
    }
    return Number(((totals.used / totals.total) * 100).toFixed(1));
  }, [systemHealth.storage.drives]);

  const tabMeta = useMemo(() => {
    return {
      cameras: `${entries.length} cameras  |  ${summary.networkOffline} offline  |  ${summary.rtsp1Stale + summary.rtsp2Stale} stale`,
      cpu: `CPU ${formatPercent(systemHealth.cpu.usagePct)}  |  RAM ${formatPercent(systemHealth.memory.usagePct)}  |  ${systemHealth.cpu.perCore.length || 0} cores`,
      storage: storageDriveCount
        ? `${storageDriveCount} drives  |  Used ${formatPercent(storageUsagePct)}`
        : 'Waiting for drive details',
    };
  }, [
    entries.length,
    storageDriveCount,
    storageUsagePct,
    summary.networkOffline,
    summary.rtsp1Stale,
    summary.rtsp2Stale,
    systemHealth.cpu.perCore.length,
    systemHealth.cpu.usagePct,
    systemHealth.memory.usagePct,
  ]);

  return (
    <div className="min-h-screen bg-slate-100 px-4 py-4 pb-12 md:px-6">
      <div className="mx-auto flex w-[80vw] max-w-none flex-col gap-4">
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-2xl font-semibold text-slate-900">Health Monitoring</h1>
              <p className="mt-1 max-w-3xl text-sm text-slate-600">
                Camera reachability, live CPU and RAM, and per-drive storage from the same Node server.
                System metrics are sampled once server-side and streamed over WebSocket, so these tab
                summaries keep updating even when their panel is inactive.
              </p>
            </div>
            <div className="rounded-2xl bg-slate-950 px-4 py-3 text-white">
              <div className="text-xs uppercase tracking-wide text-slate-300">Host</div>
              <div className="mt-2 text-lg font-semibold">{systemHealth.host || '--'}</div>
              <div className="mt-1 text-xs text-slate-400">
                CPU sample {formatDateTime(systemHealth.cpu.updatedAt)}
              </div>
            </div>
          </div>
          <div className="mt-4 grid gap-3 lg:grid-cols-3">
            <TabButton
              active={activeTab === 'cameras'}
              label="Cameras"
              detail={tabMeta.cameras}
              helper="Current camera health stays live in background."
              onClick={() => setActiveTab('cameras')}
            />
            <TabButton
              active={activeTab === 'cpu'}
              label="CPU"
              detail={tabMeta.cpu}
              helper="CPU and RAM keep updating even when this tab is inactive."
              onClick={() => setActiveTab('cpu')}
            />
            <TabButton
              active={activeTab === 'storage'}
              label="Storage"
              detail={tabMeta.storage}
              helper="Drive usage refresh is slower, but it continues in background."
              onClick={() => setActiveTab('storage')}
            />
          </div>
        </section>

        {activeTab === 'cameras' && (
          <>
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <h2 className="text-2xl font-semibold text-slate-900">Camera Health</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Live network reachability plus per-stream ffmpeg status for `rtsp1` and `rtsp2`.
                  </p>
                </div>
                <div className="w-full max-w-sm">
                  <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="camera-health-search">
                    Search cameras
                  </label>
                  <input
                    id="camera-health-search"
                    type="text"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Filter by camera name or IP"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-200"
                  />
                </div>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-3 xl:grid-cols-6">
            <div className="rounded-xl bg-slate-950 px-4 py-3 text-white">
              <div className="text-xs uppercase tracking-wide text-slate-300">Total</div>
              <div className="mt-2 text-2xl font-semibold">{entries.length}</div>
            </div>
            <div className="rounded-xl bg-emerald-50 px-4 py-3 text-emerald-800 ring-1 ring-emerald-200">
              <div className="text-xs uppercase tracking-wide text-emerald-600">Network Online</div>
              <div className="mt-2 text-2xl font-semibold">{summary.networkOnline}</div>
            </div>
            <div className="rounded-xl bg-rose-50 px-4 py-3 text-rose-800 ring-1 ring-rose-200">
              <div className="text-xs uppercase tracking-wide text-rose-600">Network Offline</div>
              <div className="mt-2 text-2xl font-semibold">{summary.networkOffline}</div>
            </div>
            <div className="rounded-xl bg-sky-50 px-4 py-3 text-sky-800 ring-1 ring-sky-200">
              <div className="text-xs uppercase tracking-wide text-sky-600">RTSP 1 Running</div>
              <div className="mt-2 text-2xl font-semibold">{summary.rtsp1Running}</div>
            </div>
            <div className="rounded-xl bg-cyan-50 px-4 py-3 text-cyan-800 ring-1 ring-cyan-200">
              <div className="text-xs uppercase tracking-wide text-cyan-600">RTSP 2 Running</div>
              <div className="mt-2 text-2xl font-semibold">{summary.rtsp2Running}</div>
            </div>
            <div className="rounded-xl bg-amber-50 px-4 py-3 text-amber-800 ring-1 ring-amber-200">
              <div className="text-xs uppercase tracking-wide text-amber-600">Any Stale</div>
              <div className="mt-2 text-2xl font-semibold">{summary.rtsp1Stale + summary.rtsp2Stale}</div>
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}
            </div>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1.15fr)]">
          <div className="space-y-3">
            {loading ? (
              <div className="rounded-2xl bg-white px-6 py-10 text-center text-sm text-slate-600 shadow-sm ring-1 ring-slate-200">
                Loading camera health...
              </div>
            ) : filteredEntries.length === 0 ? (
              <div className="rounded-2xl bg-white px-6 py-10 text-center text-sm text-slate-600 shadow-sm ring-1 ring-slate-200">
                No cameras match the current filter.
              </div>
            ) : (
              filteredEntries.map((entry) => {
              const networkLabel =
                entry.networkOnline === true ? 'online' : entry.networkOnline === false ? 'offline' : 'unknown';
              const networkBadgeClass =
                entry.networkOnline === true
                  ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                  : entry.networkOnline === false
                    ? 'bg-rose-100 text-rose-700 border border-rose-200'
                    : 'bg-slate-100 text-slate-600 border border-slate-200';

              return (
                <div key={entry.deviceName} className="rounded-2xl bg-white px-4 py-4 shadow-sm ring-1 ring-slate-200">
                  <div className="flex flex-col gap-4 2xl:flex-row 2xl:items-center">
                    <div className="min-w-0 2xl:w-64">
                      <div className="truncate text-lg font-semibold text-slate-900">{entry.deviceName}</div>
                      <div className="mt-1 text-sm text-slate-500">
                        ID {entry.deviceId ?? '--'} | {entry.ipAddress || '--'}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 2xl:w-72">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${networkBadgeClass}`}>
                        Network {networkLabel}
                      </span>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${getStatusBadgeClass(entry.rtsp1Status)}`}>
                        RTSP 1 {entry.rtsp1Status}
                      </span>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${getStatusBadgeClass(entry.rtsp2Status)}`}>
                        RTSP 2 {entry.rtsp2Status}
                      </span>
                    </div>

                    <div className="grid flex-1 gap-3 md:grid-cols-4">
                      <div className="rounded-xl bg-slate-50 px-4 py-3">
                      <div className="text-xs uppercase tracking-wide text-slate-500">Latency</div>
                      <div className="mt-2 text-xl font-semibold text-slate-900">
                        {entry.latencyMs == null ? '--' : `${entry.latencyMs} ms`}
                      </div>
                      </div>
                      <div className="rounded-xl bg-slate-50 px-4 py-3">
                      <div className="text-xs uppercase tracking-wide text-slate-500">Last Network Check</div>
                      <div className="mt-2 text-sm font-medium text-slate-900">
                        {formatDateTime(entry.networkCheckedAt)}
                      </div>
                      </div>
                      <div className="rounded-xl bg-slate-50 px-4 py-3">
                      <div className="text-xs uppercase tracking-wide text-slate-500">Last Stream Data</div>
                      <div className="mt-2 text-sm font-medium text-slate-900">
                        {formatDateTime(entry.lastSeenAt)}
                      </div>
                      </div>
                      <div className="rounded-xl bg-slate-50 px-4 py-3">
                      <div className="text-xs uppercase tracking-wide text-slate-500">Probe Error</div>
                      <div className="mt-2 text-sm font-medium text-slate-900">
                        {entry.networkError || '--'}
                      </div>
                      </div>
                    </div>

                    <div className="h-28 min-w-0 rounded-xl bg-slate-50 p-3 2xl:w-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={entry.history}>
                        <XAxis dataKey="label" hide />
                        <YAxis hide yAxisId="status" domain={[0, 100]} />
                        <YAxis hide yAxisId="latency" />
                        <Tooltip content={<HealthTooltip />} />
                        <Line
                          type="monotone"
                          dataKey="networkValue"
                          yAxisId="status"
                          stroke="#0f766e"
                          strokeWidth={2}
                          dot={false}
                          isAnimationActive={false}
                          connectNulls
                        />
                        <Line
                          type="monotone"
                          dataKey="rtsp1Value"
                          yAxisId="status"
                          stroke="#0284c7"
                          strokeWidth={2}
                          dot={false}
                          isAnimationActive={false}
                          connectNulls
                        />
                        <Line
                          type="monotone"
                          dataKey="rtsp2Value"
                          yAxisId="status"
                          stroke="#7c3aed"
                          strokeWidth={2}
                          dot={false}
                          isAnimationActive={false}
                          connectNulls
                        />
                        <Line
                          type="monotone"
                          dataKey="latencyMs"
                          yAxisId="latency"
                          stroke="#f97316"
                          strokeWidth={1.5}
                          dot={false}
                          isAnimationActive={false}
                          connectNulls
                        />
                      </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              );
              })
            )}
          </div>

          <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 xl:sticky xl:top-4 xl:h-fit">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Status Loss History</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Loss incidents stay visible after recovery. Newest loss stays on top in each list.
                </p>
              </div>
              <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                {incidentSections.reduce((sum, section) => sum + section.items.length, 0)}
              </span>
            </div>

            <div className="mt-4 grid gap-4 xl:grid-cols-3">
              {incidentSections.every((section) => section.items.length === 0) ? (
                <div className="rounded-xl bg-emerald-50 px-4 py-5 text-sm text-emerald-700 ring-1 ring-emerald-200 xl:col-span-3">
                  All cameras currently have network, RTSP 1, and RTSP 2 status.
                </div>
              ) : (
                incidentSections.map((section) => (
                  <div key={section.key} className="rounded-xl bg-slate-50 px-3 py-3 ring-1 ring-slate-200">
                    <div className="mb-3 flex items-center justify-between">
                      <div className="text-sm font-semibold text-slate-900">{section.title}</div>
                      <span className="rounded-full bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white">
                        {section.items.length}
                      </span>
                    </div>

                    {section.items.length === 0 ? (
                      <div className="rounded-lg bg-white px-3 py-3 text-xs text-slate-500 ring-1 ring-slate-200">
                        No loss incidents recorded yet.
                      </div>
                    ) : (
                      <div className="max-h-[60vh] space-y-2 overflow-auto pr-1">
                        {section.items.map((item) => (
                          <div key={`${section.key}-${item.deviceName}`} className="rounded-lg bg-white px-3 py-3 ring-1 ring-slate-200">
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <div className="truncate text-sm font-semibold text-slate-900">{item.deviceName}</div>
                                <div className="truncate text-xs text-slate-500">{item.ipAddress || '--'}</div>
                              </div>
                              <span
                                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase ${
                                  item.isRecovered
                                    ? 'border border-emerald-200 bg-emerald-100 text-emerald-700'
                                    : getStatusBadgeClass(item.currentStatus)
                                }`}
                              >
                                {item.isRecovered ? 'recovered' : item.currentStatus}
                              </span>
                            </div>

                            <div className="mt-3 grid gap-2 text-[11px] text-slate-600">
                              <div>
                                <span className="font-semibold text-slate-700">Lost:</span>{' '}
                                {formatDateTime(item.lostAt)}
                              </div>
                              <div>
                                <span className="font-semibold text-slate-700">Recovered:</span>{' '}
                                {formatDateTime(item.recoveredAt)}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
          </>
        )}

        {activeTab === 'cpu' && (
          <SystemCpuPanel
            systemHealth={systemHealth}
            loading={systemLoading}
            error={systemError}
            formatDateTime={formatDateTime}
          />
        )}

        {activeTab === 'storage' && (
          <SystemStoragePanel
            systemHealth={systemHealth}
            loading={systemLoading}
            formatDateTime={formatDateTime}
          />
        )}
      </div>
    </div>
  );
}
