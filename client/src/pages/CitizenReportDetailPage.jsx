import { ArrowLeft, MapPin } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import CategoryChip from "../components/CategoryChip";
import EmptyState from "../components/EmptyState";
import Loader from "../components/Loader";
import MapView from "../components/MapView";
import SeverityBadge from "../components/SeverityBadge";
import StatusBadge from "../components/StatusBadge";
import StatusTimeline from "../components/StatusTimeline";
import { useGetReportByIdQuery } from "../features/api/baseApi";
import { formatDateTime, resolveMediaUrl } from "../utils/format";

export default function CitizenReportDetailPage() {
    const { id } = useParams();
    const { data: report, isLoading, isError } = useGetReportByIdQuery(id);

    if (isLoading) return <Loader label="Loading report details..." />;
    if (isError || !report) {
        return (
            <EmptyState
                title="Report not found"
                description="You may only view reports submitted under your account."
                action={
                    <Link
                        to="/citizen"
                        className="rounded-lg bg-[#1E3A5F] px-4 py-2 text-xs font-semibold text-white"
                    >
                        Back to My Reports
                    </Link>
                }
            />
        );
    }

    const coords = report.location?.coordinates;

    return (
        <div className="mx-auto max-w-3xl space-y-5">
            <Link
                to="/citizen"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1E3A5F] hover:underline"
            >
                <ArrowLeft className="h-4 w-4" />
                Back to My Reports
            </Link>

            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <h1 className="text-xl font-bold text-[#1F2937]">{report.title}</h1>
                    <StatusBadge status={report.status} />
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <CategoryChip category={report.category} />
                    <SeverityBadge severity={report.severity} />
                    <span className="text-xs text-[#6B7280]">
                        Incident: {formatDateTime(report.incidentAt)}
                    </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[#1F2937]">{report.description}</p>

                <div className="mt-4 flex items-start gap-2 rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs text-[#6B7280]">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D93025]" />
                    <span>
                        <strong className="text-[#1F2937]">{report.area}</strong> · {report.address}
                    </span>
                </div>

                {coords?.length === 2 && (
                    <div className="mt-4">
                        <MapView
                            mode="single"
                            center={[coords[1], coords[0]]}
                            heightClass="h-[220px]"
                        />
                    </div>
                )}

                {report.media?.length > 0 && (
                    <div className="mt-5">
                        <h2 className="mb-2 text-sm font-semibold text-[#1F2937]">
                            Attached evidence ({report.media.length})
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
                                    <a
                                        key={idx}
                                        href={resolveMediaUrl(m.url)}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="overflow-hidden rounded-lg border border-gray-200"
                                    >
                                        <img
                                            src={resolveMediaUrl(m.url)}
                                            alt={`Evidence ${idx + 1}`}
                                            className="h-32 w-full object-cover"
                                        />
                                    </a>
                                )
                            )}
                        </div>
                    </div>
                )}
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:p-6">
                <h2 className="mb-4 text-sm font-semibold text-[#1F2937]">Status timeline</h2>
                <StatusTimeline
                    status={report.status}
                    timeline={report.timeline}
                    rejectionReason={report.rejectionReason}
                />
            </div>
        </div>
    );
}
