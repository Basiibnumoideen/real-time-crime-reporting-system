import { ExternalLink, Search } from "lucide-react";
import { useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import CategoryChip from "../components/CategoryChip";
import EmptyState from "../components/EmptyState";
import Loader from "../components/Loader";
import MapView from "../components/MapView";
import Pagination from "../components/Pagination";
import SeverityBadge from "../components/SeverityBadge";
import StatusBadge from "../components/StatusBadge";
import { useGetAuthorityReportsQuery, useGetCategoriesQuery } from "../features/api/baseApi";
import { DEFAULT_CENTER } from "../utils/constants";
import { formatRelativeTime } from "../utils/format";

export default function AuthorityDashboardPage() {
    const highlightIds = useSelector((state) => state.notifications.liveHighlightIds);
    const [filters, setFilters] = useState({
        q: "",
        category: "",
        status: "",
        severity: "",
        from: "",
        to: "",
        sort: "newest",
        page: 1,
    });
    const [selectedReport, setSelectedReport] = useState(null);

    const { data: categories = [] } = useGetCategoriesQuery();
    const { data, isLoading, isError } = useGetAuthorityReportsQuery({
        ...filters,
        limit: 12,
    });

    const items = data?.items ?? [];
    const counts = data?.counts ?? { approved: 0, in_progress: 0, resolved: 0, total: 0 };
    const pagination = data?.pagination;

    const updateFilter = (key, value) =>
        setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));

    const clearFilters = () =>
        setFilters({
            q: "",
            category: "",
            status: "",
            severity: "",
            from: "",
            to: "",
            sort: "newest",
            page: 1,
        });

    const hasActiveFilters =
        filters.q || filters.category || filters.status || filters.severity || filters.from || filters.to;

    return (
        <div className="space-y-4">
            {/* Header + Live indicator + counts */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <div className="flex items-center gap-2.5">
                        <h1 className="text-2xl font-bold text-[#1F2937]">Authority Live Map</h1>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-[#15803D] border border-emerald-200">
                            <span className="h-2 w-2 animate-pulse rounded-full bg-[#15803D]" />
                            Live
                        </span>
                    </div>
                    <p className="text-xs text-[#6B7280]">
                        Showing verified incidents only · New approvals appear in real time
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <div className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs">
                        <span className="text-[#6B7280]">Verified:</span>{" "}
                        <strong className="text-blue-700">{counts.approved}</strong>
                    </div>
                    <div className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs">
                        <span className="text-[#6B7280]">In Progress:</span>{" "}
                        <strong className="text-amber-700">{counts.in_progress}</strong>
                    </div>
                    <div className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs">
                        <span className="text-[#6B7280]">Resolved:</span>{" "}
                        <strong className="text-[#15803D]">{counts.resolved}</strong>
                    </div>
                </div>
            </div>

            {/* Filter Bar */}
            <div className="rounded-2xl border border-gray-200 bg-white p-3.5 shadow-xs">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
                    <div className="relative lg:col-span-2">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            value={filters.q}
                            onChange={(e) => updateFilter("q", e.target.value)}
                            placeholder="Search title, description, area..."
                            className="min-h-[40px] w-full rounded-lg border border-gray-300 pl-9 pr-3 text-sm focus:border-[#1E3A5F] focus:outline-none"
                        />
                    </div>

                    <select
                        value={filters.category}
                        onChange={(e) => updateFilter("category", e.target.value)}
                        aria-label="Filter by category"
                        className="min-h-[40px] rounded-lg border border-gray-300 bg-white px-3 text-sm"
                    >
                        <option value="">Category: All</option>
                        {categories.map((c) => (
                            <option key={c._id} value={c._id}>
                                {c.name}
                            </option>
                        ))}
                    </select>

                    <select
                        value={filters.status}
                        onChange={(e) => updateFilter("status", e.target.value)}
                        aria-label="Filter by status"
                        className="min-h-[40px] rounded-lg border border-gray-300 bg-white px-3 text-sm"
                    >
                        <option value="">Status: All Verified</option>
                        <option value="approved">Verified</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                    </select>

                    <select
                        value={filters.severity}
                        onChange={(e) => updateFilter("severity", e.target.value)}
                        aria-label="Filter by severity"
                        className="min-h-[40px] rounded-lg border border-gray-300 bg-white px-3 text-sm"
                    >
                        <option value="">Severity: Any</option>
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                    </select>

                    <select
                        value={filters.sort}
                        onChange={(e) => updateFilter("sort", e.target.value)}
                        aria-label="Sort incidents"
                        className="min-h-[40px] rounded-lg border border-gray-300 bg-white px-3 text-sm"
                    >
                        <option value="newest">Sort: Newest</option>
                        <option value="severity">Sort: Severity</option>
                    </select>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                    <label className="flex items-center gap-1.5 text-[#6B7280]">
                        From
                        <input
                            type="date"
                            value={filters.from}
                            onChange={(e) => updateFilter("from", e.target.value)}
                            className="rounded-lg border border-gray-300 px-2 py-1 text-xs text-[#1F2937]"
                        />
                    </label>
                    <label className="flex items-center gap-1.5 text-[#6B7280]">
                        To
                        <input
                            type="date"
                            value={filters.to}
                            onChange={(e) => updateFilter("to", e.target.value)}
                            className="rounded-lg border border-gray-300 px-2 py-1 text-xs text-[#1F2937]"
                        />
                    </label>
                    {hasActiveFilters && (
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="ml-auto font-semibold text-[#D93025] hover:underline"
                        >
                            Clear filters
                        </button>
                    )}
                </div>
            </div>

            {/* Map + Right Incident Panel */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="rounded-2xl border border-gray-200 bg-white p-2.5 shadow-xs lg:col-span-7 xl:col-span-8">
                    <MapView
                        mode="display"
                        reports={items}
                        center={DEFAULT_CENTER}
                        zoom={12}
                        heightClass="h-[380px] sm:h-[480px] lg:h-[580px]"
                        selectedId={selectedReport?._id}
                        highlightIds={highlightIds}
                        onSelectReport={setSelectedReport}
                        showControls
                    />
                    <div className="mt-2.5 flex flex-wrap items-center gap-3 px-1 text-xs text-[#6B7280]">
                        {categories.map((cat) => (
                            <span key={cat._id} className="inline-flex items-center gap-1.5">
                                <span
                                    className="h-2.5 w-2.5 rounded-full"
                                    style={{ backgroundColor: cat.color || "#475569" }}
                                />
                                {cat.name}
                            </span>
                        ))}
                    </div>
                </div>

                <div className="flex flex-col rounded-2xl border border-gray-200 bg-white p-4 shadow-xs lg:col-span-5 xl:col-span-4">
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-[#1F2937]">
                            Verified Incidents
                        </h2>
                        <span className="text-xs text-[#6B7280]">
                            {pagination?.total ?? items.length} matching
                        </span>
                    </div>

                    {isLoading ? (
                        <Loader label="Loading incidents..." />
                    ) : isError ? (
                        <EmptyState title="Failed to load incidents" description="Check connection and retry." />
                    ) : items.length === 0 ? (
                        <EmptyState
                            title="No matching incidents"
                            description="No verified incidents match the active filters."
                            action={
                                hasActiveFilters && (
                                    <button
                                        type="button"
                                        onClick={clearFilters}
                                        className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-[#1E3A5F]"
                                    >
                                        Clear filters
                                    </button>
                                )
                            }
                        />
                    ) : (
                        <>
                            <div className="flex-1 space-y-2.5 overflow-y-auto lg:max-h-[500px] pr-1">
                                {items.map((report) => {
                                    const active = selectedReport?._id === report._id;
                                    const isNew = highlightIds.includes(report._id);
                                    return (
                                        <div
                                            key={report._id}
                                            onClick={() => setSelectedReport(report)}
                                            className={`cursor-pointer rounded-xl border p-3 transition ${
                                                active
                                                    ? "border-[#1E3A5F] bg-blue-50/40"
                                                    : isNew
                                                    ? "border-red-300 bg-red-50/40"
                                                    : "border-gray-200 hover:bg-gray-50"
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <CategoryChip category={report.category} />
                                                <span className="text-[11px] text-[#6B7280]">
                                                    {formatRelativeTime(report.createdAt)}
                                                </span>
                                            </div>
                                            <p className="mt-1.5 text-sm font-semibold text-[#1F2937] line-clamp-1">
                                                {report.title}
                                            </p>
                                            <p className="mt-0.5 text-xs text-[#6B7280]">
                                                {report.area} · {report.reporterLabel}
                                            </p>
                                            <div className="mt-2.5 flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-1.5">
                                                    <StatusBadge status={report.status} short />
                                                    <SeverityBadge severity={report.severity} />
                                                </div>
                                                <Link
                                                    to={`/authority/incidents/${report._id}`}
                                                    onClick={(e) => e.stopPropagation()}
                                                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A5F] hover:underline"
                                                >
                                                    Manage
                                                    <ExternalLink className="h-3 w-3" />
                                                </Link>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {pagination && (
                                <Pagination
                                    page={pagination.page}
                                    pages={pagination.pages}
                                    total={pagination.total}
                                    onPageChange={(p) => setFilters((prev) => ({ ...prev, page: p }))}
                                />
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
