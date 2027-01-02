import { Search, Shield } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import CategoryChip from "../components/CategoryChip";
import Loader from "../components/Loader";
import SeverityBadge from "../components/SeverityBadge";
import StatusBadge from "../components/StatusBadge";
import StatusTimeline from "../components/StatusTimeline";
import { useLazyTrackReportQuery } from "../features/api/baseApi";
import { getSharedSocket } from "../hooks/useSocket";
import { formatDateTime } from "../utils/format";

export default function TrackReportPage() {
    const [searchParams, setSearchParams] = useSearchParams();
    const activeId = (searchParams.get("id") || "").trim().toUpperCase();
    const [inputId, setInputId] = useState(activeId);

    const [triggerTrack, { data, isFetching, isError, error }] = useLazyTrackReportQuery();

    useEffect(() => {
        if (activeId) {
            triggerTrack(activeId);
        }
    }, [activeId, triggerTrack]);

    // Subscribe to live tracking room via Socket.IO
    useEffect(() => {
        const socket = getSharedSocket();
        if (!socket || !activeId) return;

        socket.emit("join:track", activeId);
        const onUpdate = () => {
            triggerTrack(activeId);
        };
        socket.on("report:statusUpdated", onUpdate);

        return () => {
            socket.emit("leave:track", activeId);
            socket.off("report:statusUpdated", onUpdate);
        };
    }, [activeId, triggerTrack]);

    const handleSubmit = (e) => {
        e.preventDefault();
        const normalized = inputId.trim().toUpperCase();
        if (!normalized) return;
        setSearchParams({ id: normalized });
        triggerTrack(normalized);
    };

    return (
        <div className="mx-auto max-w-xl px-4 py-8">
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                <h1 className="text-2xl font-bold text-[#1F2937]">Track Report</h1>
                <p className="mt-1 text-sm text-[#6B7280]">
                    Enter your anonymous tracking ID (e.g., <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs">SW-7K2P9Q</code>) to follow progress.
                </p>

                <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
                    <div className="relative flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            value={inputId}
                            onChange={(e) => setInputId(e.target.value.toUpperCase())}
                            placeholder="SW-7K2P9Q"
                            aria-label="Tracking ID"
                            className="min-h-[44px] w-full rounded-xl border border-gray-300 pl-9 pr-3 font-mono text-sm uppercase tracking-wider focus:border-[#1E3A5F] focus:outline-none"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={isFetching}
                        className="min-h-[44px] rounded-xl bg-[#1E3A5F] px-5 text-sm font-semibold text-white hover:bg-[#162C49] disabled:opacity-60"
                    >
                        {isFetching ? "Checking..." : "Track"}
                    </button>
                </form>
            </div>

            {isFetching && <Loader label="Looking up tracking ID..." />}

            {isError && !isFetching && (
                <div className="mt-5 rounded-2xl border border-red-200 bg-white p-6 text-center shadow-xs">
                    <p className="text-sm font-semibold text-[#D93025]">
                        {error?.data?.message || "No report found for this ID."}
                    </p>
                    <p className="mt-1 text-xs text-[#6B7280]">
                        Double-check all 6 characters after <span className="font-mono">SW-</span>.
                    </p>
                </div>
            )}

            {data && !isFetching && !isError && (
                <div className="mt-5 space-y-4">
                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                            <h2 className="text-lg font-bold text-[#1F2937]">{data.title}</h2>
                            <StatusBadge status={data.status} />
                        </div>
                        <p className="mt-1 text-xs text-[#6B7280]">
                            {data.area} · Submitted {formatDateTime(data.createdAt)}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                            <CategoryChip category={data.category} />
                            <SeverityBadge severity={data.severity} />
                            {data.isAnonymous && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                                    <Shield className="h-3 w-3" />
                                    Anonymous
                                </span>
                            )}
                            {data.mediaCount > 0 && (
                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                                    {data.mediaCount} media
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs">
                        <h3 className="mb-4 text-sm font-semibold text-[#1F2937]">Status timeline</h3>
                        <StatusTimeline
                            status={data.status}
                            timeline={data.timeline}
                            rejectionReason={data.rejectionReason}
                        />
                    </div>

                    <div className="flex items-center gap-2 px-1 text-xs text-[#6B7280]">
                        <span className="h-2 w-2 rounded-full bg-[#15803D]" />
                        Live: this page updates automatically when the status changes
                    </div>
                </div>
            )}
        </div>
    );
}
