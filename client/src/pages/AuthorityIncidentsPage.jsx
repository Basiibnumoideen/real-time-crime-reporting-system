import { Search } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import CategoryChip from "../components/CategoryChip";
import EmptyState from "../components/EmptyState";
import Loader from "../components/Loader";
import Pagination from "../components/Pagination";
import SeverityBadge from "../components/SeverityBadge";
import StatusBadge from "../components/StatusBadge";
import { useGetAuthorityReportsQuery, useGetCategoriesQuery } from "../features/api/baseApi";
import { formatDateTime } from "../utils/format";

export default function AuthorityIncidentsPage() {
    const [filters, setFilters] = useState({
        q: "",
        category: "",
        status: "",
        severity: "",
        sort: "newest",
        page: 1,
    });

    const { data: categories = [] } = useGetCategoriesQuery();
    const { data, isLoading, isError } = useGetAuthorityReportsQuery({
        ...filters,
        limit: 10,
    });

    const items = data?.items ?? [];
    const counts = data?.counts ?? { approved: 0, in_progress: 0, resolved: 0, total: 0 };
    const pagination = data?.pagination;

    const updateFilter = (key, val) => setFilters((p) => ({ ...p, [key]: val, page: 1 }));
    const clearFilters = () =>
        setFilters({ q: "", category: "", status: "", severity: "", sort: "newest", page: 1 });

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-[#1F2937]">Incident Management List</h1>
                    <p className="text-sm text-[#6B7280]">
                        All verified incidents ready for officer action and status updates.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                    <span className="rounded-lg border border-gray-200 bg-white px-3 py-1.5">
                        Verified: <strong>{counts.approved}</strong>
                    </span>
                    <span className="rounded-lg border border-gray-200 bg-white px-3 py-1.5">
                        In Progress: <strong>{counts.in_progress}</strong>
                    </span>
                    <span className="rounded-lg border border-gray-200 bg-white px-3 py-1.5">
                        Resolved: <strong>{counts.resolved}</strong>
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-5">
                <div className="relative lg:col-span-2">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                        type="text"
                        value={filters.q}
                        onChange={(e) => updateFilter("q", e.target.value)}
                        placeholder="Search keyword or area..."
                        className="min-h-[40px] w-full rounded-lg border border-gray-300 pl-9 pr-3 text-sm"
                    />
                </div>
                <select
                    value={filters.category}
                    onChange={(e) => updateFilter("category", e.target.value)}
                    className="min-h-[40px] rounded-lg border border-gray-300 bg-white px-3 text-sm"
                >
                    <option value="">All Categories</option>
                    {categories.map((c) => (
                        <option key={c._id} value={c._id}>
                            {c.name}
                        </option>
                    ))}
                </select>
                <select
                    value={filters.status}
                    onChange={(e) => updateFilter("status", e.target.value)}
                    className="min-h-[40px] rounded-lg border border-gray-300 bg-white px-3 text-sm"
                >
                    <option value="">All Statuses</option>
                    <option value="approved">Verified</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                </select>
                <select
                    value={filters.sort}
                    onChange={(e) => updateFilter("sort", e.target.value)}
                    className="min-h-[40px] rounded-lg border border-gray-300 bg-white px-3 text-sm"
                >
                    <option value="newest">Newest First</option>
                    <option value="severity">Highest Severity</option>
                </select>
            </div>

            {isLoading ? (
                <Loader label="Loading incident table..." />
            ) : isError ? (
                <EmptyState title="Unable to load incidents" description="Please try again." />
            ) : items.length === 0 ? (
                <EmptyState
                    title="No matching incidents"
                    description="Try clearing your search or status filter."
                    action={
                        <button
                            type="button"
                            onClick={clearFilters}
                            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-[#1E3A5F]"
                        >
                            Clear filters
                        </button>
                    }
                />
            ) : (
                <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase text-[#6B7280]">
                                <tr>
                                    <th className="px-4 py-3">Incident</th>
                                    <th className="px-4 py-3">Category</th>
                                    <th className="px-4 py-3">Area</th>
                                    <th className="px-4 py-3">Severity</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Reported</th>
                                    <th className="px-4 py-3 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {items.map((item) => (
                                    <tr key={item._id} className="hover:bg-gray-50/70">
                                        <td className="px-4 py-3 font-medium text-[#1F2937]">
                                            {item.title}
                                        </td>
                                        <td className="px-4 py-3">
                                            <CategoryChip category={item.category} />
                                        </td>
                                        <td className="px-4 py-3 text-[#6B7280]">{item.area}</td>
                                        <td className="px-4 py-3">
                                            <SeverityBadge severity={item.severity} />
                                        </td>
                                        <td className="px-4 py-3">
                                            <StatusBadge status={item.status} short />
                                        </td>
                                        <td className="px-4 py-3 text-xs text-[#6B7280]">
                                            {formatDateTime(item.createdAt)}
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <Link
                                                to={`/authority/incidents/${item._id}`}
                                                className="inline-flex rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-[#1E3A5F] hover:bg-gray-100"
                                            >
                                                Open
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {pagination && (
                        <div className="border-t border-gray-100 px-4 pb-4">
                            <Pagination
                                page={pagination.page}
                                pages={pagination.pages}
                                total={pagination.total}
                                onPageChange={(p) => setFilters((prev) => ({ ...prev, page: p }))}
                            />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
