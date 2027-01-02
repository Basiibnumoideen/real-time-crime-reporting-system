import { Clock, MapPin } from "lucide-react";
import { formatRelativeTime } from "../utils/format";
import CategoryChip from "./CategoryChip";
import SeverityBadge from "./SeverityBadge";
import StatusBadge from "./StatusBadge";

export default function IncidentCard({ report, onClick, isSelected = false }) {
    return (
        <article
            onClick={onClick}
            onKeyDown={(e) => {
                if (onClick && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    onClick();
                }
            }}
            tabIndex={onClick ? 0 : undefined}
            role={onClick ? "button" : undefined}
            className={`rounded-xl border bg-white p-4 shadow-xs transition ${
                onClick ? "cursor-pointer hover:border-[#1E3A5F]/40 hover:shadow-sm" : ""
            } ${isSelected ? "border-[#1E3A5F] ring-2 ring-[#1E3A5F]/15" : "border-gray-200"}`}
        >
            <div className="flex flex-wrap items-start justify-between gap-2">
                <CategoryChip category={report.category} />
                <div className="flex items-center gap-1.5">
                    {report.severity && <SeverityBadge severity={report.severity} />}
                    <StatusBadge status={report.status} short />
                </div>
            </div>
            <h3 className="mt-2.5 text-sm font-semibold text-[#1F2937] line-clamp-2">
                {report.title}
            </h3>
            {report.description && (
                <p className="mt-1 text-xs text-[#6B7280] line-clamp-2">{report.description}</p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#6B7280]">
                <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                    {report.area}
                </span>
                <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                    {formatRelativeTime(report.createdAt)}
                </span>
            </div>
        </article>
    );
}
