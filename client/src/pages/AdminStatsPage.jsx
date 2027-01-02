import Loader from "../components/Loader";
import { useGetAdminStatsQuery } from "../features/api/baseApi";
import { STATUS_META } from "../utils/constants";

export default function AdminStatsPage() {
    const { data, isLoading } = useGetAdminStatsQuery();

    if (isLoading || !data) return <Loader label="Computing analytics..." />;

    const { statusCounts, byCategory, bySeverity, anonymity, daily } = data;
    const total = statusCounts.total || 0;
    const maxCat = Math.max(1, ...byCategory.map((c) => c.count));
    const maxDay = Math.max(1, ...daily.map((d) => d.count));

    const resolvedPct = total ? Math.round((statusCounts.resolved / total) * 100) : 0;
    const anonPct = total ? Math.round((anonymity.anonymous / total) * 100) : 0;

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-[#1F2937]">Platform Statistics</h1>
                <p className="text-sm text-[#6B7280]">
                    Incident volume by category, status, severity, and daily reporting trends.
                </p>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
                    <p className="text-xs text-[#6B7280]">Total Reports</p>
                    <p className="mt-1 text-2xl font-bold text-[#1E3A5F]">{total}</p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
                    <p className="text-xs text-[#6B7280]">Pending Review</p>
                    <p className="mt-1 text-2xl font-bold text-amber-600">{statusCounts.pending}</p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
                    <p className="text-xs text-[#6B7280]">Resolution Rate</p>
                    <p className="mt-1 text-2xl font-bold text-[#15803D]">{resolvedPct}%</p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
                    <p className="text-xs text-[#6B7280]">Anonymous Share</p>
                    <p className="mt-1 text-2xl font-bold text-[#1F2937]">{anonPct}%</p>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Reports by Category */}
                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
                    <h2 className="text-base font-semibold text-[#1F2937]">Reports by Category</h2>
                    <div className="mt-4 space-y-3">
                        {byCategory.map((cat) => (
                            <div key={cat._id || cat.name}>
                                <div className="mb-1 flex justify-between text-xs">
                                    <span className="font-medium text-[#1F2937]">{cat.name}</span>
                                    <span className="text-[#6B7280]">{cat.count}</span>
                                </div>
                                <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                                    <div
                                        className="h-full rounded-full transition-all"
                                        style={{
                                            width: `${Math.round((cat.count / maxCat) * 100)}%`,
                                            backgroundColor: cat.color || "#1E3A5F",
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Reports by Status */}
                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
                    <h2 className="text-base font-semibold text-[#1F2937]">Reports by Status</h2>
                    <div className="mt-4 space-y-3">
                        {["pending", "approved", "in_progress", "resolved", "rejected"].map((st) => {
                            const count = statusCounts[st] || 0;
                            const pct = total ? Math.round((count / total) * 100) : 0;
                            const meta = STATUS_META[st];
                            return (
                                <div key={st}>
                                    <div className="mb-1 flex justify-between text-xs">
                                        <span className="font-medium text-[#1F2937]">{meta.label}</span>
                                        <span className="text-[#6B7280]">
                                            {count} ({pct}%)
                                        </span>
                                    </div>
                                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                                        <div
                                            className="h-full rounded-full transition-all"
                                            style={{
                                                width: `${pct}%`,
                                                backgroundColor: meta.dot,
                                            }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="mt-6 grid grid-cols-3 gap-2 border-t border-gray-100 pt-4 text-center">
                        <div>
                            <p className="text-xs text-[#6B7280]">Low Severity</p>
                            <p className="text-lg font-bold text-[#1F2937]">{bySeverity.low || 0}</p>
                        </div>
                        <div>
                            <p className="text-xs text-[#6B7280]">Medium</p>
                            <p className="text-lg font-bold text-amber-600">{bySeverity.medium || 0}</p>
                        </div>
                        <div>
                            <p className="text-xs text-[#6B7280]">High Severity</p>
                            <p className="text-lg font-bold text-[#D93025]">{bySeverity.high || 0}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Reports by Day (14-Day Trend) */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
                <h2 className="text-base font-semibold text-[#1F2937]">Reports Over Last 14 Days</h2>
                <div className="mt-6 flex h-44 items-end gap-2">
                    {daily.map((d) => {
                        const heightPct = Math.round((d.count / maxDay) * 100);
                        return (
                            <div
                                key={d.date}
                                className="group flex flex-1 flex-col items-center justify-end gap-1.5"
                                title={`${d.date}: ${d.count} reports`}
                            >
                                <span className="text-[11px] font-semibold text-[#1E3A5F]">
                                    {d.count > 0 ? d.count : ""}
                                </span>
                                <div className="flex h-32 w-full items-end rounded-t-md bg-slate-100">
                                    <div
                                        className="w-full rounded-t-md bg-[#1E3A5F] transition-all group-hover:bg-[#D93025]"
                                        style={{ height: `${Math.max(heightPct, d.count > 0 ? 8 : 0)}%` }}
                                    />
                                </div>
                                <span className="text-[10px] text-[#6B7280]">
                                    {d.date.slice(5)}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
