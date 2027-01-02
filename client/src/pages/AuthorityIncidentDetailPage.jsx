import { ArrowLeft, CheckCircle2, Clock, MapPin, Shield, User } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import CategoryChip from "../components/CategoryChip";
import EmptyState from "../components/EmptyState";
import Loader from "../components/Loader";
import MapView from "../components/MapView";
import Modal from "../components/Modal";
import SeverityBadge from "../components/SeverityBadge";
import StatusBadge from "../components/StatusBadge";
import {
    useGetReportByIdQuery,
    useUpdateReportStatusMutation,
} from "../features/api/baseApi";
import { formatDateTime, getErrorMessage, resolveMediaUrl } from "../utils/format";

const NEXT_STATUS_OPTIONS = {
    approved: [
        { value: "in_progress", label: "In Progress" },
        { value: "resolved", label: "Resolved" },
    ],
    in_progress: [{ value: "resolved", label: "Resolved" }],
};

export default function AuthorityIncidentDetailPage() {
    const { id } = useParams();
    const { data: report, isLoading, isError } = useGetReportByIdQuery(id);
    const [updateStatus, { isLoading: saving }] = useUpdateReportStatusMutation();

    const [nextStatus, setNextStatus] = useState("");
    const [note, setNote] = useState("");
    const [error, setError] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    const [lightboxUrl, setLightboxUrl] = useState("");

    const options = report ? NEXT_STATUS_OPTIONS[report.status] || [] : [];
    const effectiveNextStatus = options.some((o) => o.value === nextStatus)
        ? nextStatus
        : options[0]?.value || "";

    if (isLoading) return <Loader label="Loading incident details..." />;
    if (isError || !report) {
        return (
            <EmptyState
                title="Incident unavailable"
                description="Only verified incidents can be accessed in the authority workspace."
                action={
                    <Link
                        to="/authority"
                        className="rounded-lg bg-[#1E3A5F] px-4 py-2 text-xs font-semibold text-white"
                    >
                        Back to Live Map
                    </Link>
                }
            />
        );
    }

    const handleUpdate = async (e) => {
        e.preventDefault();
        setError("");
        setSuccessMsg("");
        if (!note.trim()) {
            setError("Please add an official response note.");
            return;
        }
        try {
            await updateStatus({ id: report._id, status: effectiveNextStatus, note: note.trim() }).unwrap();
            setNote("");
            setSuccessMsg("Status updated and reporter notified.");
        } catch (err) {
            setError(getErrorMessage(err));
        }
    };

    const coords = report.location?.coordinates;

    return (
        <div className="mx-auto max-w-5xl space-y-5">
            <Link
                to="/authority"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E3A5F] hover:underline"
            >
                <ArrowLeft className="h-4 w-4" />
                Back to Live Map
            </Link>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Main incident details */}
                <div className="space-y-5 lg:col-span-7">
                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:p-6">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <h1 className="text-xl font-bold text-[#1F2937]">{report.title}</h1>
                            <StatusBadge status={report.status} />
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                            <CategoryChip category={report.category} />
                            <SeverityBadge severity={report.severity} />
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                                {report.isAnonymous ? (
                                    <>
                                        <Shield className="h-3 w-3" />
                                        Anonymous
                                    </>
                                ) : (
                                    <>
                                        <User className="h-3 w-3" />
                                        {report.reporterLabel}
                                    </>
                                )}
                            </span>
                        </div>

                        <p className="mt-4 text-sm leading-relaxed text-[#1F2937]">
                            {report.description}
                        </p>

                        <dl className="mt-4 grid grid-cols-1 gap-2 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-2">
                            <div className="flex items-start gap-2">
                                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D93025]" />
                                <div>
                                    <dt className="font-semibold text-[#1F2937]">{report.area}</dt>
                                    <dd className="text-[#6B7280]">{report.address}</dd>
                                </div>
                            </div>
                            <div className="flex items-start gap-2">
                                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A5F]" />
                                <div>
                                    <dt className="font-semibold text-[#1F2937]">Incident Time</dt>
                                    <dd className="text-[#6B7280]">{formatDateTime(report.incidentAt)}</dd>
                                </div>
                            </div>
                        </dl>

                        {coords?.length === 2 && (
                            <div className="mt-4">
                                <MapView
                                    mode="single"
                                    center={[coords[1], coords[0]]}
                                    heightClass="h-[240px]"
                                />
                            </div>
                        )}

                        {report.media?.length > 0 && (
                            <div className="mt-5">
                                <h2 className="mb-2 text-sm font-semibold text-[#1F2937]">
                                    Evidence ({report.media.length})
                                </h2>
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                    {report.media.map((m, idx) =>
                                        m.type === "video" ? (
                                            <video
                                                key={idx}
                                                src={resolveMediaUrl(m.url)}
                                                controls
                                                className="h-32 w-full rounded-lg border border-gray-200 bg-black object-cover"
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
                                                    className="h-32 w-full object-cover"
                                                />
                                            </button>
                                        )
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Status Update & Activity Log */}
                <div className="space-y-5 lg:col-span-5">
                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
                        <h2 className="text-base font-semibold text-[#1F2937]">Update Status</h2>
                        {options.length === 0 ? (
                            <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-[#15803D]">
                                <CheckCircle2 className="h-4 w-4 shrink-0" />
                                This incident is resolved and cannot be changed further.
                            </div>
                        ) : (
                            <form onSubmit={handleUpdate} className="mt-3 space-y-3">
                                {error && (
                                    <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#D93025]">
                                        {error}
                                    </p>
                                )}
                                {successMsg && (
                                    <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-[#15803D]">
                                        {successMsg}
                                    </p>
                                )}

                                <div>
                                    <label
                                        htmlFor="auth-next-status"
                                        className="mb-1 block text-xs font-medium text-[#6B7280]"
                                    >
                                        Next status
                                    </label>
                                    <select
                                        id="auth-next-status"
                                        value={effectiveNextStatus}
                                        onChange={(e) => setNextStatus(e.target.value)}
                                        className="min-h-[42px] w-full rounded-lg border border-gray-300 bg-white px-3 text-sm font-medium"
                                    >
                                        {options.map((opt) => (
                                            <option key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label
                                        htmlFor="auth-note"
                                        className="mb-1 block text-xs font-medium text-[#6B7280]"
                                    >
                                        Response note (required)
                                    </label>
                                    <textarea
                                        id="auth-note"
                                        rows={3}
                                        value={note}
                                        onChange={(e) => setNote(e.target.value)}
                                        placeholder="Describe dispatch, CCTV checks, or resolution action..."
                                        className="w-full rounded-lg border border-gray-300 p-3 text-sm focus:border-[#1E3A5F] focus:outline-none"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="min-h-[44px] w-full rounded-xl bg-[#1E3A5F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#162C49] disabled:opacity-60"
                                >
                                    {saving ? "Updating..." : "Update Status"}
                                </button>
                            </form>
                        )}
                    </div>

                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
                        <h2 className="mb-3 text-base font-semibold text-[#1F2937]">Activity Log</h2>
                        <div className="space-y-3">
                            {(report.history || []).map((item) => (
                                <div
                                    key={item._id}
                                    className="rounded-xl border border-gray-100 bg-slate-50 p-3 text-xs"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-semibold text-[#1E3A5F]">
                                            {item.fromStatus ? `${item.fromStatus} → ${item.toStatus}` : item.toStatus}
                                        </span>
                                        <span className="text-[#6B7280]">
                                            {formatDateTime(item.createdAt)}
                                        </span>
                                    </div>
                                    {item.note && (
                                        <p className="mt-1 text-[#1F2937]">{item.note}</p>
                                    )}
                                    <p className="mt-1 text-[11px] text-[#6B7280]">
                                        Actor: {item.changedBy ? `${item.changedBy.name} (${item.changedBy.role})` : "Anonymous / Reporter"}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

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
