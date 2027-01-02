import { Check, Flag, Shield, User, X } from "lucide-react";
import { useState } from "react";
import CategoryChip from "../components/CategoryChip";
import EmptyState from "../components/EmptyState";
import Loader from "../components/Loader";
import MapView from "../components/MapView";
import Modal from "../components/Modal";
import Pagination from "../components/Pagination";
import SeverityBadge from "../components/SeverityBadge";
import StatusBadge from "../components/StatusBadge";
import {
    useGetAdminReportsQuery,
    useReviewAdminReportMutation,
} from "../features/api/baseApi";
import { formatDateTime, formatRelativeTime, getErrorMessage, resolveMediaUrl } from "../utils/format";

export default function AdminReviewPage() {
    const [queueFilter, setQueueFilter] = useState("all");
    const [page, setPage] = useState(1);
    const [selectedId, setSelectedId] = useState(null);

    const [rejectModalOpen, setRejectModalOpen] = useState(false);
    const [rejectReason, setRejectReason] = useState("");
    const [actionError, setActionError] = useState("");
    const [lightboxUrl, setLightboxUrl] = useState("");

    const queryArgs = {
        status: "pending",
        page,
        limit: 10,
        ...(queueFilter === "anonymous" ? { anonymous: "true" } : {}),
        ...(queueFilter === "media" ? { hasMedia: "true" } : {}),
    };

    const { data, isLoading } = useGetAdminReportsQuery(queryArgs);
    const [reviewReport, { isLoading: reviewing }] = useReviewAdminReportMutation();

    const items = data?.items ?? [];
    const counts = data?.counts ?? { total: 0, pending: 0, approved: 0, in_progress: 0, resolved: 0, rejected: 0 };
    const pagination = data?.pagination;

    const activeReport = items.find((r) => r._id === selectedId) || items[0] || null;

    const handleAction = async (action, reason = "") => {
        if (!activeReport) return;
        setActionError("");
        try {
            await reviewReport({ id: activeReport._id, action, reason }).unwrap();
            setRejectModalOpen(false);
            setRejectReason("");
        } catch (err) {
            setActionError(getErrorMessage(err));
        }
    };

    const chipClass = (active) =>
        `rounded-full px-3 py-1 text-xs font-medium transition ${
            active
                ? "bg-[#1E3A5F] text-white"
                : "bg-gray-100 text-[#1F2937] hover:bg-gray-200"
        }`;

    return (
        <div className="space-y-5">
            <div>
                <h1 className="text-2xl font-bold text-[#1F2937]">Admin Review Queue</h1>
                <p className="text-sm text-[#6B7280]">
                    Verify incoming reports before they become visible to authorities and the public.
                </p>
            </div>

            {/* Status Counts Row */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {[
                    { label: "Pending Review", val: counts.pending, color: "text-gray-800" },
                    { label: "Verified", val: counts.approved, color: "text-blue-700" },
                    { label: "In Progress", val: counts.in_progress, color: "text-amber-700" },
                    { label: "Resolved", val: counts.resolved, color: "text-[#15803D]" },
                    { label: "Rejected", val: counts.rejected, color: "text-[#D93025]" },
                ].map((c) => (
                    <div key={c.label} className="rounded-xl border border-gray-200 bg-white p-3.5 shadow-xs">
                        <p className="text-xs text-[#6B7280]">{c.label}</p>
                        <p className={`mt-1 text-xl font-bold ${c.color}`}>{c.val}</p>
                    </div>
                ))}
            </div>

            {isLoading ? (
                <Loader label="Loading review queue..." />
            ) : (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                    {/* Queue List */}
                    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs lg:col-span-5">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-[#1F2937]">
                                {counts.pending} pending · newest first
                            </p>
                            <div className="flex gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setQueueFilter("all");
                                        setPage(1);
                                    }}
                                    className={chipClass(queueFilter === "all")}
                                >
                                    All
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setQueueFilter("anonymous");
                                        setPage(1);
                                    }}
                                    className={chipClass(queueFilter === "anonymous")}
                                >
                                    Anonymous
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setQueueFilter("media");
                                        setPage(1);
                                    }}
                                    className={chipClass(queueFilter === "media")}
                                >
                                    With media
                                </button>
                            </div>
                        </div>

                        {items.length === 0 ? (
                            <EmptyState
                                title="Review queue is empty"
                                description="All pending reports matching this filter have been moderated."
                            />
                        ) : (
                            <>
                                <div className="space-y-2">
                                    {items.map((item) => {
                                        const isSelected = item._id === activeReport?._id;
                                        return (
                                            <button
                                                key={item._id}
                                                type="button"
                                                onClick={() => {
                                                    setSelectedId(item._id);
                                                    setActionError("");
                                                }}
                                                className={`w-full rounded-xl border p-3 text-left transition ${
                                                    isSelected
                                                        ? "border-[#1E3A5F] bg-blue-50/50"
                                                        : "border-gray-200 hover:bg-gray-50"
                                                }`}
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <CategoryChip category={item.category} />
                                                    <span className="text-[11px] text-[#6B7280]">
                                                        {formatRelativeTime(item.createdAt)}
                                                    </span>
                                                </div>
                                                <p className="mt-1.5 text-sm font-semibold text-[#1F2937] line-clamp-1">
                                                    {item.title}
                                                </p>
                                                <p className="mt-0.5 text-xs text-[#6B7280]">
                                                    {item.area} · {item.isAnonymous ? "Anonymous" : "Named"}
                                                    {item.media?.length ? ` · ${item.media.length} media` : ""}
                                                </p>
                                            </button>
                                        );
                                    })}
                                </div>
                                {pagination && (
                                    <Pagination
                                        page={pagination.page}
                                        pages={pagination.pages}
                                        total={pagination.total}
                                        onPageChange={setPage}
                                    />
                                )}
                            </>
                        )}
                    </div>

                    {/* Detail Pane */}
                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs lg:col-span-7">
                        {!activeReport ? (
                            <EmptyState
                                title="Select a report to review"
                                description="Choose any pending report from the queue to inspect location, description, and evidence."
                            />
                        ) : (
                            <div className="space-y-4">
                                <div className="flex flex-wrap items-center gap-2">
                                    <CategoryChip category={activeReport.category} />
                                    <SeverityBadge severity={activeReport.severity} />
                                    <StatusBadge status={activeReport.status} />
                                </div>

                                <div>
                                    <h2 className="text-xl font-bold text-[#1F2937]">
                                        {activeReport.title}
                                    </h2>
                                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#6B7280]">
                                        {activeReport.isAnonymous ? (
                                            <>
                                                <Shield className="h-3.5 w-3.5" />
                                                Anonymous reporter
                                            </>
                                        ) : (
                                            <>
                                                <User className="h-3.5 w-3.5" />
                                                {activeReport.reporterLabel}
                                                {activeReport.reporter?.email ? ` (${activeReport.reporter.email})` : ""}
                                            </>
                                        )}
                                        <span>· Submitted {formatRelativeTime(activeReport.createdAt)}</span>
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <div className="rounded-xl border border-gray-200 p-4">
                                        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
                                            Description
                                        </h3>
                                        <p className="mt-1.5 text-sm leading-relaxed text-[#1F2937]">
                                            {activeReport.description}
                                        </p>
                                        <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-gray-100 pt-3 text-xs">
                                            <div>
                                                <dt className="text-[#6B7280]">Incident time</dt>
                                                <dd className="font-medium text-[#1F2937]">
                                                    {formatDateTime(activeReport.incidentAt)}
                                                </dd>
                                            </div>
                                            <div>
                                                <dt className="text-[#6B7280]">Location</dt>
                                                <dd className="font-medium text-[#1F2937]">
                                                    {activeReport.area}
                                                </dd>
                                                <dd className="text-[11px] text-[#6B7280]">
                                                    {activeReport.address}
                                                </dd>
                                            </div>
                                        </dl>
                                    </div>

                                    <div>
                                        {activeReport.location?.coordinates?.length === 2 ? (
                                            <MapView
                                                mode="single"
                                                center={[
                                                    activeReport.location.coordinates[1],
                                                    activeReport.location.coordinates[0],
                                                ]}
                                                heightClass="h-[210px]"
                                            />
                                        ) : (
                                            <div className="flex h-[210px] items-center justify-center rounded-xl border border-dashed border-gray-300 bg-gray-50 text-xs text-[#6B7280]">
                                                No map pin attached (text address only)
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {activeReport.media?.length > 0 && (
                                    <div>
                                        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
                                            Evidence ({activeReport.media.length})
                                        </h3>
                                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                            {activeReport.media.map((m, idx) =>
                                                m.type === "video" ? (
                                                    <video
                                                        key={idx}
                                                        src={resolveMediaUrl(m.url)}
                                                        controls
                                                        className="h-28 w-full rounded-lg border border-gray-200 bg-black object-cover"
                                                    />
                                                ) : (
                                                    <button
                                                        key={idx}
                                                        type="button"
                                                        onClick={() => setLightboxUrl(resolveMediaUrl(m.url))}
                                                        className="overflow-hidden rounded-lg border border-gray-200 hover:opacity-90"
                                                    >
                                                        <img
                                                            src={resolveMediaUrl(m.url)}
                                                            alt={`Evidence ${idx + 1}`}
                                                            className="h-28 w-full object-cover"
                                                        />
                                                    </button>
                                                )
                                            )}
                                        </div>
                                    </div>
                                )}

                                {actionError && (
                                    <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#D93025]">
                                        {actionError}
                                    </p>
                                )}

                                {/* Action Bar */}
                                <div className="flex flex-wrap items-center gap-2.5 border-t border-gray-100 pt-4">
                                    <button
                                        type="button"
                                        disabled={reviewing}
                                        onClick={() => handleAction("approve")}
                                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#15803D] px-5 py-2 text-sm font-semibold text-white hover:bg-[#166534] disabled:opacity-60"
                                    >
                                        <Check className="h-4 w-4" />
                                        Approve
                                    </button>
                                    <button
                                        type="button"
                                        disabled={reviewing}
                                        onClick={() => {
                                            setActionError("");
                                            setRejectModalOpen(true);
                                        }}
                                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#D93025] bg-white px-4 py-2 text-sm font-semibold text-[#D93025] hover:bg-red-50 disabled:opacity-60"
                                    >
                                        <X className="h-4 w-4" />
                                        Reject...
                                    </button>
                                    <button
                                        type="button"
                                        disabled={reviewing}
                                        onClick={() => handleAction("spam", "Flagged as spam by moderator")}
                                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-[#1F2937] hover:bg-gray-50 disabled:opacity-60"
                                    >
                                        <Flag className="h-4 w-4 text-gray-500" />
                                        Flag as Spam
                                    </button>
                                    <span className="text-xs text-[#6B7280]">
                                        Approving alerts authorities immediately.
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Reject Reason Dialog */}
            <Modal
                isOpen={rejectModalOpen}
                onClose={() => setRejectModalOpen(false)}
                title="Reject Report"
            >
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (!rejectReason.trim()) {
                            setActionError("A rejection reason is required.");
                            return;
                        }
                        handleAction("reject", rejectReason.trim());
                    }}
                    className="space-y-4"
                >
                    <p className="text-xs text-[#6B7280]">
                        Provide a clear reason. This will be shown to the reporter when they check status.
                    </p>
                    {actionError && (
                        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#D93025]">
                            {actionError}
                        </p>
                    )}
                    <textarea
                        rows={3}
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="e.g., Duplicate report or insufficient incident details"
                        className="w-full rounded-lg border border-gray-300 p-3 text-sm focus:border-[#D93025] focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setRejectModalOpen(false)}
                            className="min-h-[40px] rounded-lg border border-gray-300 px-4 text-sm font-medium"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={reviewing}
                            className="min-h-[40px] rounded-lg bg-[#D93025] px-4 text-sm font-semibold text-white hover:bg-[#B91C1C]"
                        >
                            {reviewing ? "Rejecting..." : "Confirm Reject"}
                        </button>
                    </div>
                </form>
            </Modal>

            <Modal
                isOpen={Boolean(lightboxUrl)}
                onClose={() => setLightboxUrl("")}
                title="Evidence Preview"
                maxWidth="max-w-3xl"
            >
                {lightboxUrl && (
                    <img
                        src={lightboxUrl}
                        alt="Evidence full view"
                        className="max-h-[75vh] w-full rounded-lg object-contain"
                    />
                )}
            </Modal>
        </div>
    );
}
