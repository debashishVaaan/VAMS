import React, { useMemo } from 'react';
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const HISTORY_LIMIT = 120;
export const SYSTEM_HEALTH_UPDATE_TYPE = 'SYSTEM_HEALTH_UPDATE';

function toFiniteNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatPercent(value) {
  const parsed = toFiniteNumber(value);
  return parsed == null ? '--' : `${parsed.toFixed(1)}%`;
}

export function formatBytes(value) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return '--';
  }
  if (parsed === 0) {
    return '0 B';
  }
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  const exponent = Math.min(Math.floor(Math.log(parsed) / Math.log(1024)), units.length - 1);
  const scaled = parsed / 1024 ** exponent;
  const digits = exponent >= 3 ? 1 : 0;
  return `${scaled.toFixed(digits)} ${units[exponent]}`;
}

export function getStalenessLabel(updatedAt, expectedMs) {
  const ts = Number(updatedAt);
  if (!Number.isFinite(ts) || ts <= 0) {
    return 'waiting for samples';
  }

  const age = Date.now() - ts;
  if (expectedMs && age > expectedMs * 3) {
    return `stale ${Math.round(age / 1000)}s ago`;
  }
  return `live ${Math.max(0, Math.round(age / 1000))}s ago`;
}

function getUsageTone(value) {
  const usage = toFiniteNumber(value);
  if (usage == null) {
    return {
      bar: 'bg-slate-300',
      text: 'text-slate-700',
      ring: 'ring-slate-200',
      panel: 'bg-slate-50',
      badge: 'border border-slate-200 bg-slate-100 text-slate-600',
    };
  }
  if (usage >= 90) {
    return {
      bar: 'bg-rose-500',
      text: 'text-rose-700',
      ring: 'ring-rose-200',
      panel: 'bg-rose-50',
      badge: 'border border-rose-200 bg-rose-100 text-rose-700',
    };
  }
  if (usage >= 80) {
    return {
      bar: 'bg-amber-500',
      text: 'text-amber-700',
      ring: 'ring-amber-200',
      panel: 'bg-amber-50',
      badge: 'border border-amber-200 bg-amber-100 text-amber-700',
    };
  }
  return {
    bar: 'bg-emerald-500',
    text: 'text-emerald-700',
    ring: 'ring-emerald-200',
    panel: 'bg-emerald-50',
    badge: 'border border-emerald-200 bg-emerald-100 text-emerald-700',
  };
}

function SystemTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) {
    return null;
  }

  const values = payload.reduce((acc, item) => {
    acc[item.dataKey] = item.value;
    return acc;
  }, {});

  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 shadow-lg">
      <div className="font-semibold text-slate-900">{label}</div>
      <div>CPU: {values.cpuUsagePct == null ? '--' : `${Number(values.cpuUsagePct).toFixed(1)}%`}</div>
      <div>RAM: {values.ramUsagePct == null ? '--' : `${Number(values.ramUsagePct).toFixed(1)}%`}</div>
    </div>
  );
}

function MetricCard({ title, value, detail, tone = 'slate' }) {
  const classes =
    tone === 'emerald'
      ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
      : tone === 'rose'
        ? 'bg-rose-50 text-rose-800 ring-rose-200'
      : tone === 'amber'
          ? 'bg-amber-50 text-amber-800 ring-amber-200'
          : tone === 'sky'
            ? 'bg-sky-50 text-sky-800 ring-sky-200'
            : 'bg-white text-slate-900 ring-slate-200';

  return (
    <div className={`rounded-2xl px-4 py-3 ring-1 ${classes}`}>
      <div className="text-xs uppercase tracking-wide">{title}</div>
      <div className="mt-2 text-2xl font-semibold">{value}</div>
      {detail ? <div className="mt-1 text-xs opacity-80">{detail}</div> : null}
    </div>
  );
}

export function TabButton({ active, label, detail, helper, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl px-4 py-3 text-left ring-1 transition ${
        active
          ? 'bg-slate-950 text-white ring-slate-950'
          : 'bg-white text-slate-900 ring-slate-200 hover:bg-slate-50'
      }`}
    >
      <div className="text-sm font-semibold">{label}</div>
      <div className={`mt-1 text-xs ${active ? 'text-slate-300' : 'text-slate-600'}`}>{detail}</div>
      <div className={`mt-2 text-[11px] ${active ? 'text-slate-400' : 'text-slate-500'}`}>{helper}</div>
    </button>
  );
}

export function createEmptySystemHealth() {
  return {
    ts: null,
    host: '',
    cpu: {
      usagePct: null,
      updatedAt: null,
      sampleMs: null,
      perCore: [],
    },
    memory: {
      totalBytes: null,
      usedBytes: null,
      freeBytes: null,
      usagePct: null,
      updatedAt: null,
    },
    storage: {
      updatedAt: null,
      error: '',
      sampleMs: null,
      drives: [],
    },
    history: [],
  };
}

export function normalizeSystemHealthPayload(raw = {}) {
  const base = createEmptySystemHealth();
  const cpu = raw?.cpu || {};
  const memory = raw?.memory || {};
  const storage = raw?.storage || {};

  return {
    ts: toFiniteNumber(raw?.ts),
    host: (raw?.host || '').toString().trim(),
    cpu: {
      usagePct: toFiniteNumber(cpu?.usagePct),
      updatedAt: toFiniteNumber(cpu?.updatedAt),
      sampleMs: toFiniteNumber(cpu?.sampleMs),
      perCore: Array.isArray(cpu?.perCore)
        ? cpu.perCore.map((core, index) => ({
            core: Number.isFinite(Number(core?.core)) ? Number(core.core) : index,
            usagePct: toFiniteNumber(core?.usagePct),
          }))
        : base.cpu.perCore,
    },
    memory: {
      totalBytes: toFiniteNumber(memory?.totalBytes),
      usedBytes: toFiniteNumber(memory?.usedBytes),
      freeBytes: toFiniteNumber(memory?.freeBytes),
      usagePct: toFiniteNumber(memory?.usagePct),
      updatedAt: toFiniteNumber(memory?.updatedAt),
    },
    storage: {
      updatedAt: toFiniteNumber(storage?.updatedAt),
      error: storage?.error || '',
      sampleMs: toFiniteNumber(storage?.sampleMs),
      drives: Array.isArray(storage?.drives)
        ? storage.drives.map((drive) => ({
            name: (drive?.name || '').toString().trim(),
            volumeName: (drive?.volumeName || '').toString().trim(),
            totalBytes: toFiniteNumber(drive?.totalBytes),
            usedBytes: toFiniteNumber(drive?.usedBytes),
            freeBytes: toFiniteNumber(drive?.freeBytes),
            usagePct: toFiniteNumber(drive?.usagePct),
          }))
        : base.storage.drives,
    },
    history: Array.isArray(raw?.history)
      ? raw.history
          .map((item) => ({
            ts: toFiniteNumber(item?.ts),
            label: item?.label || new Date(Number(item?.ts) || Date.now()).toLocaleTimeString('en-GB', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }),
            cpuUsagePct: toFiniteNumber(item?.cpuUsagePct),
            ramUsagePct: toFiniteNumber(item?.ramUsagePct),
          }))
          .filter((item) => item.ts != null)
          .slice(-HISTORY_LIMIT)
      : base.history,
  };
}

export function SystemCpuPanel({ systemHealth, loading, error, formatDateTime }) {
  const cpuTone = getUsageTone(systemHealth.cpu.usagePct);
  const ramTone = getUsageTone(systemHealth.memory.usagePct);

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">CPU and Memory</h2>
            <p className="mt-1 text-sm text-slate-600">
              Shared server-side samples retained for the latest {HISTORY_LIMIT} points. Updates continue
              even while another tab is active.
            </p>
          </div>
          <div className="text-sm text-slate-600">
            Last sample: {formatDateTime(systemHealth.cpu.updatedAt || systemHealth.memory.updatedAt)}
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            title="CPU"
            value={formatPercent(systemHealth.cpu.usagePct)}
            detail={getStalenessLabel(systemHealth.cpu.updatedAt, systemHealth.cpu.sampleMs)}
            tone={systemHealth.cpu.usagePct >= 90 ? 'rose' : systemHealth.cpu.usagePct >= 80 ? 'amber' : 'emerald'}
          />
          <MetricCard
            title="RAM"
            value={formatPercent(systemHealth.memory.usagePct)}
            detail={`${formatBytes(systemHealth.memory.usedBytes)} / ${formatBytes(systemHealth.memory.totalBytes)}`}
            tone={systemHealth.memory.usagePct >= 90 ? 'rose' : systemHealth.memory.usagePct >= 80 ? 'amber' : 'emerald'}
          />
          <MetricCard title="Cores" value={systemHealth.cpu.perCore.length || 0} detail="Current per-core usage below" />
          <MetricCard title="Retention" value={systemHealth.history.length} detail={`Up to ${HISTORY_LIMIT} samples kept in memory`} tone="sky" />
        </div>

        {error ? (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        ) : null}
      </section>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Usage Trend</h3>
              <p className="mt-1 text-xs text-slate-500">CPU and RAM trend from the shared sampler.</p>
            </div>
            <div className="text-xs text-slate-500">{loading ? 'Loading...' : `${systemHealth.history.length} samples`}</div>
          </div>

          <div className="mt-4 h-72 rounded-2xl bg-slate-50 p-3">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={systemHealth.history}>
                <XAxis dataKey="label" hide />
                <YAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`} />
                <Tooltip content={<SystemTooltip />} />
                <Line type="monotone" dataKey="cpuUsagePct" stroke="#0f766e" strokeWidth={2.5} dot={false} isAnimationActive={false} connectNulls />
                <Line type="monotone" dataKey="ramUsagePct" stroke="#0284c7" strokeWidth={2.5} dot={false} isAnimationActive={false} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Current Snapshot</h3>
              <p className="mt-1 text-xs text-slate-500">Overall health and memory footprint.</p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${cpuTone.badge}`}>{formatPercent(systemHealth.cpu.usagePct)}</span>
          </div>

          <div className="mt-4 space-y-4">
            <div className={`rounded-2xl px-4 py-4 ring-1 ${cpuTone.panel} ${cpuTone.ring}`}>
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-slate-900">Overall CPU</div>
                <div className={`text-sm font-semibold ${cpuTone.text}`}>{formatPercent(systemHealth.cpu.usagePct)}</div>
              </div>
              <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/80">
                <div
                  className={`h-full rounded-full ${cpuTone.bar}`}
                  style={{ width: `${Math.max(0, Math.min(100, systemHealth.cpu.usagePct || 0))}%` }}
                />
              </div>
            </div>

            <div className={`rounded-2xl px-4 py-4 ring-1 ${ramTone.panel} ${ramTone.ring}`}>
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-slate-900">RAM Usage</div>
                <div className={`text-sm font-semibold ${ramTone.text}`}>{formatPercent(systemHealth.memory.usagePct)}</div>
              </div>
              <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/80">
                <div
                  className={`h-full rounded-full ${ramTone.bar}`}
                  style={{ width: `${Math.max(0, Math.min(100, systemHealth.memory.usagePct || 0))}%` }}
                />
              </div>
              <div className="mt-3 grid gap-2 text-xs text-slate-600">
                <div>Total: {formatBytes(systemHealth.memory.totalBytes)}</div>
                <div>Used: {formatBytes(systemHealth.memory.usedBytes)}</div>
                <div>Free: {formatBytes(systemHealth.memory.freeBytes)}</div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Per-Core Usage</h3>
            <p className="mt-1 text-xs text-slate-500">Current load by CPU core.</p>
          </div>
          <div className="text-xs text-slate-500">
            {getStalenessLabel(systemHealth.cpu.updatedAt, systemHealth.cpu.sampleMs)}
          </div>
        </div>

        {systemHealth.cpu.perCore.length === 0 ? (
          <div className="mt-4 rounded-xl bg-slate-50 px-4 py-5 text-sm text-slate-600 ring-1 ring-slate-200">
            Waiting for per-core samples...
          </div>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {systemHealth.cpu.perCore.map((core) => {
              const tone = getUsageTone(core.usagePct);
              return (
                <div key={core.core} className={`rounded-2xl px-4 py-3 ring-1 ${tone.panel} ${tone.ring}`}>
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-semibold text-slate-900">Core {core.core}</div>
                    <div className={`text-sm font-semibold ${tone.text}`}>{formatPercent(core.usagePct)}</div>
                  </div>
                  <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/80">
                    <div
                      className={`h-full rounded-full ${tone.bar}`}
                      style={{ width: `${Math.max(0, Math.min(100, core.usagePct || 0))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export function SystemStoragePanel({ systemHealth, loading, formatDateTime }) {
  const storageSummary = useMemo(() => {
    const drives = Array.isArray(systemHealth.storage.drives) ? systemHealth.storage.drives : [];
    const totals = drives.reduce(
      (acc, drive) => {
        acc.totalBytes += drive.totalBytes || 0;
        acc.usedBytes += drive.usedBytes || 0;
        if ((drive.usagePct || 0) >= 90) {
          acc.critical += 1;
        } else if ((drive.usagePct || 0) >= 80) {
          acc.warning += 1;
        }
        return acc;
      },
      { totalBytes: 0, usedBytes: 0, warning: 0, critical: 0 }
    );

    return {
      driveCount: drives.length,
      totalBytes: totals.totalBytes,
      usedBytes: totals.usedBytes,
      warning: totals.warning,
      critical: totals.critical,
      usagePct: totals.totalBytes > 0 ? Number(((totals.usedBytes / totals.totalBytes) * 100).toFixed(1)) : null,
    };
  }, [systemHealth.storage.drives]);

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Storage</h2>
            <p className="mt-1 text-sm text-slate-600">
              Fixed-drive usage on the server. Storage refresh runs in the background even while this tab is inactive.
            </p>
          </div>
          <div className="text-sm text-slate-600">Last scan: {formatDateTime(systemHealth.storage.updatedAt)}</div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard title="Drives" value={storageSummary.driveCount} detail="Detected fixed drives" />
          <MetricCard
            title="Used"
            value={formatPercent(storageSummary.usagePct)}
            detail={`${formatBytes(storageSummary.usedBytes)} / ${formatBytes(storageSummary.totalBytes)}`}
            tone={storageSummary.usagePct >= 90 ? 'rose' : storageSummary.usagePct >= 80 ? 'amber' : 'emerald'}
          />
          <MetricCard title="Warnings" value={storageSummary.warning} detail="Drives above 80%" tone="amber" />
          <MetricCard title="Critical" value={storageSummary.critical} detail="Drives above 90%" tone="rose" />
        </div>

        {systemHealth.storage.error ? (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {systemHealth.storage.error}
          </div>
        ) : null}
      </section>

      {systemHealth.storage.drives.length === 0 ? (
        <div className="rounded-2xl bg-white px-6 py-10 text-center text-sm text-slate-600 shadow-sm ring-1 ring-slate-200">
          {loading ? 'Loading storage details...' : 'No storage drives reported yet.'}
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {systemHealth.storage.drives
            .slice()
            .sort((left, right) => (right.usagePct || 0) - (left.usagePct || 0))
            .map((drive) => {
              const tone = getUsageTone(drive.usagePct);
              return (
                <section
                  key={drive.name || drive.volumeName}
                  className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-900">{drive.name || 'Drive'}</h3>
                      <p className="mt-1 text-sm text-slate-500">{drive.volumeName || 'No volume label'}</p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${tone.badge}`}>
                      {formatPercent(drive.usagePct)}
                    </span>
                  </div>

                  <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${tone.bar}`}
                      style={{ width: `${Math.max(0, Math.min(100, drive.usagePct || 0))}%` }}
                    />
                  </div>

                  <div className="mt-4 grid gap-3 md:grid-cols-3">
                    <div className="rounded-xl bg-slate-50 px-4 py-3">
                      <div className="text-xs uppercase tracking-wide text-slate-500">Used</div>
                      <div className="mt-2 text-lg font-semibold text-slate-900">{formatBytes(drive.usedBytes)}</div>
                    </div>
                    <div className="rounded-xl bg-slate-50 px-4 py-3">
                      <div className="text-xs uppercase tracking-wide text-slate-500">Free</div>
                      <div className="mt-2 text-lg font-semibold text-slate-900">{formatBytes(drive.freeBytes)}</div>
                    </div>
                    <div className="rounded-xl bg-slate-50 px-4 py-3">
                      <div className="text-xs uppercase tracking-wide text-slate-500">Total</div>
                      <div className="mt-2 text-lg font-semibold text-slate-900">{formatBytes(drive.totalBytes)}</div>
                    </div>
                  </div>
                </section>
              );
            })}
        </div>
      )}
    </div>
  );
}
