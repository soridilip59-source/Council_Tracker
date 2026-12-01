import { useState, useEffect, useMemo } from "react";
import { goalApi } from "../../services/api";
import {
  History,
  CheckCircle2,
  XCircle,
  Clock,
  Calendar,
  Search,
  Filter,
  AlertTriangle,
  User,
} from "lucide-react";

function formatDateYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getWeekBounds(offsetWeeks = 0) {
  const now = new Date();
  const day = now.getDay(); // 0 = Sun, 1 = Mon
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday + offsetWeeks * 7);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return {
    startDate: formatDateYMD(monday),
    endDate: formatDateYMD(sunday),
  };
}

function getLast30DaysBounds() {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - 29);
  return {
    startDate: formatDateYMD(start),
    endDate: formatDateYMD(end),
  };
}

export default function GoalHistory() {
  const prevWeek = useMemo(() => getWeekBounds(-1), []);

  const [preset, setPreset] = useState("prev_week");
  const [startDate, setStartDate] = useState(prevWeek.startDate);
  const [endDate, setEndDate] = useState(prevWeek.endDate);
  const [statusFilter, setStatusFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const applyPreset = (key) => {
    setPreset(key);
    if (key === "prev_week") {
      const range = getWeekBounds(-1);
      setStartDate(range.startDate);
      setEndDate(range.endDate);
    } else if (key === "this_week") {
      const range = getWeekBounds(0);
      setStartDate(range.startDate);
      setEndDate(range.endDate);
    } else if (key === "last_30") {
      const range = getLast30DaysBounds();
      setStartDate(range.startDate);
      setEndDate(range.endDate);
    } else if (key === "all") {
      setStartDate("");
      setEndDate("");
    }
  };

  useEffect(() => {
    let active = true;
    async function loadHistory() {
      setLoading(true);
      setError("");
      try {
        const params = {};
        if (startDate && endDate) {
          params.startDate = startDate;
          params.endDate = endDate;
        }
        if (statusFilter) {
          params.status = statusFilter;
        }
        const res = await goalApi.getMy(params);
        if (active) {
          setGoals(res.data?.data || []);
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || "Failed to load goal history");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHistory();
    return () => {
      active = false;
    };
  }, [startDate, endDate, statusFilter]);

  const filteredGoals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return goals;
    return goals.filter(
      (g) =>
        (g.title || "").toLowerCase().includes(q) ||
        (g.description || "").toLowerCase().includes(q) ||
        (g.assignedToName || "").toLowerCase().includes(q) ||
        (g.incompleteReason || "").toLowerCase().includes(q)
    );
  }, [goals, searchQuery]);

  const stats = useMemo(() => {
    const total = filteredGoals.length;
    const completed = filteredGoals.filter((g) => (g.status || "").toUpperCase() === "COMPLETED").length;
    const incomplete = filteredGoals.filter((g) => (g.status || "").toUpperCase() === "INCOMPLETE").length;
    const pending = filteredGoals.filter((g) => (g.status || "").toUpperCase() === "PENDING").length;
    const finalized = completed + incomplete;
    const rate = finalized > 0 ? Math.round((completed / finalized) * 100) : "N/A";
    return { total, completed, incomplete, pending, rate };
  }, [filteredGoals]);

  const groupedByDate = useMemo(() => {
    const map = new Map();
    for (const g of filteredGoals) {
      const dateKey = g.goalDate || "Unknown Date";
      if (!map.has(dateKey)) map.set(dateKey, []);
      map.get(dateKey).push(g);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredGoals]);

  const getStatusBadge = (status) => {
    const s = (status || "PENDING").toUpperCase();
    if (s === "COMPLETED") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
          <CheckCircle2 size={12} />
          Completed
        </span>
      );
    }
    if (s === "INCOMPLETE") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700">
          <XCircle size={12} />
          Incomplete
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700">
        <Clock size={12} />
        Pending
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <History className="text-indigo-600" size={24} />
            <span>Goal History</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Review your previously set goals (previous week, past 30 days, or all-time) and check whether they were Completed or Incomplete.
          </p>
        </div>
      </div>

      {/* Quick Range Presets & Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: "prev_week", label: "Previous Week" },
            { key: "this_week", label: "This Week" },
            { key: "last_30", label: "Last 30 Days" },
            { key: "all", label: "All History" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => applyPreset(tab.key)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                preset === tab.key
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
              Start Date
            </label>
            <div className="relative">
              <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setPreset("custom");
                  setStartDate(e.target.value);
                }}
                className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
              End Date
            </label>
            <div className="relative">
              <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setPreset("custom");
                  setEndDate(e.target.value);
                }}
                className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
              Status
            </label>
            <div className="relative">
              <Filter size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
              >
                <option value="">All Statuses</option>
                <option value="COMPLETED">Completed</option>
                <option value="INCOMPLETE">Incomplete</option>
                <option value="PENDING">Pending</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 uppercase mb-1">
              Search Goals
            </label>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, member, reason..."
                className="w-full pl-8 pr-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Goals</p>
          <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats.total}</h3>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-[11px] font-semibold text-emerald-600 uppercase tracking-wider">Completed</p>
          <h3 className="text-2xl font-bold text-emerald-600 mt-1">{stats.completed}</h3>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-[11px] font-semibold text-rose-600 uppercase tracking-wider">Incomplete</p>
          <h3 className="text-2xl font-bold text-rose-600 mt-1">{stats.incomplete}</h3>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-[11px] font-semibold text-amber-600 uppercase tracking-wider">Pending</p>
          <h3 className="text-2xl font-bold text-amber-600 mt-1">{stats.pending}</h3>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <p className="text-[11px] font-semibold text-indigo-600 uppercase tracking-wider">Completion Rate</p>
          <h3 className="text-2xl font-bold text-indigo-600 mt-1">
            {stats.rate !== "N/A" ? `${stats.rate}%` : "N/A"}
          </h3>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          {error}
        </div>
      )}

      {/* Goals List Grouped by Date */}
      {loading ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-xs text-slate-500">
          Loading goal history...
        </div>
      ) : groupedByDate.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-2">
          <History size={28} className="mx-auto text-slate-300" />
          <p className="text-sm font-semibold text-slate-700">No goals found for this period</p>
          <p className="text-xs text-slate-500">
            Try switching to &ldquo;Last 30 Days&rdquo; or &ldquo;All History&rdquo; to view older goals.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {groupedByDate.map(([dateKey, dayGoals]) => (
            <div key={dateKey} className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar size={15} className="text-indigo-600" />
                  <span className="text-xs font-bold text-slate-800">{dateKey}</span>
                </div>
                <span className="text-[11px] font-semibold text-slate-500">
                  {dayGoals.length} {dayGoals.length === 1 ? "goal" : "goals"}
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {dayGoals.map((goal) => (
                  <div key={goal.goalId} className="p-4 sm:p-5 space-y-2 hover:bg-slate-50/60 transition">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-bold text-slate-900">{goal.title}</h4>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            (goal.priority || "").toUpperCase() === "HIGH"
                              ? "bg-rose-100 text-rose-700"
                              : (goal.priority || "").toUpperCase() === "LOW"
                              ? "bg-slate-100 text-slate-600"
                              : "bg-indigo-100 text-indigo-700"
                          }`}
                        >
                          {goal.priority || "MEDIUM"}
                        </span>
                      </div>
                      {getStatusBadge(goal.status)}
                    </div>

                    {goal.description && (
                      <p className="text-xs text-slate-600 leading-relaxed">{goal.description}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 pt-1">
                      <span className="inline-flex items-center gap-1">
                        <User size={12} className="text-slate-400" />
                        Assigned to: <strong className="text-slate-700">{goal.assignedToName || goal.memberName || "Self"}</strong>
                      </span>
                      {goal.expectedOutcome && (
                        <span>
                          Expected Outcome: <strong className="text-slate-700">{goal.expectedOutcome}</strong>
                        </span>
                      )}
                    </div>

                    {(goal.status || "").toUpperCase() === "INCOMPLETE" && goal.incompleteReason && (
                      <div className="mt-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                        <AlertTriangle size={14} className="shrink-0 mt-0.5 text-rose-600" />
                        <span>
                          <strong>Incomplete Reason:</strong> {goal.incompleteReason}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
