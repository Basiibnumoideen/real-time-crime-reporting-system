import { Search, Trash2 } from "lucide-react";
import { useState } from "react";
import CategoryChip from "../components/CategoryChip";
import EmptyState from "../components/EmptyState";
import Loader from "../components/Loader";
import Modal from "../components/Modal";
import Pagination from "../components/Pagination";
import SeverityBadge from "../components/SeverityBadge";
import StatusBadge from "../components/StatusBadge";
import {
    useDeleteAdminReportMutation,
    useGetAdminReportsQuery,
    useGetCategoriesQuery,
} from "../features/api/baseApi";
import { formatDateTime } from "../utils/format";

export default function AdminAllIncidentsPage() {
    const [filters, setFilters] = useState({ q: "", status: "", category: "", page: 1 });
    const [deleteTarget, setDeleteTarget] = useState(null);

    const { data: categories = [] } = useGetCategoriesQuery();
    const { data, isLoading } = useGetAdminReportsQuery({ ...filters, limit: 12 });
    const [deleteReport, { isLoading: deleting }] = useDeleteAdminReportMutation();

    const items = data?.items ?? [];
    const pagination = data?.pagination;

    const handleDelete = async () => {
        if (!deleteTarget) return;
        await deleteReport(deleteTarget._id);
        setDeleteTarget(null);
    };

    return (
        <div className="space-y-5">
            <div>
                <h1 className="text-2xl font-bold text-[#1F2937]">All Incidents</h1>
                <p className="text-sm text-[#6B7280]">
                    Search, filter, or permanently delete reports across all statuses.
                </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:grid-cols-3">
                <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                        type="text"
                        value={filters.q}
                        onChange={(e) => setFilters((p) => ({ ...p, q: e.target.value, page: 1 }))}
                        placeholder="Search title, description, area..."
                        className="min-h-[40px] w-full rounded-lg border border-gray-300 pl-9 pr-3 text-sm"
                    />
                </div>
                <select
                    value={filters.status}
                    onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value, page: 1 }))}
                    className="min-h-[40px] rounded-lg border border-gray-300 bg-white px-3 text-sm"
                >
                    <option value="">All Statuses</option>
                    <option value="pending">Pending Review</option>
                    <option value="approved">Verified</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="rejected">Rejected</option>
                </select>
                <select
                    value={filters.category}
                    onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value, page: 1 }))}
                    className="min-h-[40px] rounded-lg border border-gray-300 bg-white px-3 text-sm"
                >
                    <option value="">All Categories</option>
                    {categories.map((c) => (
                        <option key={c._id} value={c._id}>
                            {c.name}
                        </option>
                    ))}
                </select>
            </div>

            {isLoading ? (
                <Loader label="Loading all incidents..." />
            ) : items.length === 0 ? (
                <EmptyState title="No incidents found" description="No reports match your filters." />
            ) : (
                <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase text-[#6B7280]">
                                <tr>
                                    <th className="px-4 py-3">Title</th>
                                    <th className="px-4 py-3">Category</th>
                                    <th className="px-4 py-3">Reporter</th>
                                    <th className="px-4 py-3">Severity</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Submitted</th>
                                    <th className="px-4 py-3 text-right">Delete</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {items.map((item) => (
                                    <tr key={item._id} className="hover:bg-gray-50">
                                        <td className="min-w-[14rem] px-4 py-3 font-medium text-[#1F2937]">
                                            <p className="line-clamp-1">{item.title}</p>
                                            <p className="text-xs font-normal text-[#6B7280]">{item.area}</p>
                                        </td>
                                        <td className="px-4 py-3">
                                            <CategoryChip category={item.category} />
                                        </td>
                                        <td className="px-4 py-3 text-xs text-[#6B7280]">
                                            {item.reporterLabel}
                                        </td>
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
                                            <button
                                                type="button"
                                                onClick={() => setDeleteTarget(item)}
                                                aria-label={`Delete ${item.title}`}
                                                className="inline-flex rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-[#D93025]"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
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

            <Modal
                isOpen={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                title="Delete Report Permanently"
            >
                <p className="text-sm text-[#1F2937]">
                    Are you sure you want to permanently delete{" "}
                    <strong>{deleteTarget?.title}</strong> and its status history? This cannot be undone.
                </p>
                <div className="mt-5 flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={() => setDeleteTarget(null)}
                        className="min-h-[40px] rounded-lg border border-gray-300 px-4 text-sm font-medium"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        disabled={deleting}
                        onClick={handleDelete}
                        className="min-h-[40px] rounded-lg bg-[#D93025] px-4 text-sm font-semibold text-white hover:bg-[#B91C1C]"
                    >
                        {deleting ? "Deleting..." : "Delete"}
                    </button>
                </div>
            </Modal>
        </div>
    );
}
