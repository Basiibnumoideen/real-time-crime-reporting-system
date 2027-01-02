import { Check, Clock, XCircle } from "lucide-react";
import { formatDateTime } from "../utils/format";

const STEPS = [
    { key: "pending", title: "Reported" },
    { key: "approved", title: "Verified by admin" },
    { key: "in_progress", title: "In Progress" },
    { key: "resolved", title: "Resolved" },
];

const ORDER = {
    pending: 0,
    approved: 1,
    in_progress: 2,
    resolved: 3,
};

export default function StatusTimeline({ status, timeline = [], rejectionReason = "" }) {
    const timeByStatus = new Map();
    timeline.forEach((entry) => {
        if (!timeByStatus.has(entry.toStatus)) {
            timeByStatus.set(entry.toStatus, entry.createdAt);
        }
    });

    if (status === "rejected") {
        const rejectedTime = timeByStatus.get("rejected");
        const submittedTime = timeByStatus.get("pending");
        return (
            <div className="space-y-4">
                <div className="flex gap-3">
                    <div className="flex flex-col items-center">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white">
                            <Check className="h-3.5 w-3.5" />
                        </span>
                        <div className="mt-1 h-8 w-0.5 bg-red-200" />
                    </div>
                    <div>
                        <p className="text-sm font-semibold text-[#1F2937]">Reported</p>
                        <p className="text-xs text-[#6B7280]">{formatDateTime(submittedTime)}</p>
                    </div>
                </div>
                <div className="flex gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#D93025] text-white">
                        <XCircle className="h-4 w-4" />
                    </span>
                    <div className="flex-1">
                        <p className="text-sm font-semibold text-[#D93025]">Rejected by moderator</p>
                        <p className="text-xs text-[#6B7280]">{formatDateTime(rejectedTime)}</p>
                        {rejectionReason && (
                            <div className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                                <strong>Reason:</strong> {rejectionReason}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    const currentRank = ORDER[status] ?? 0;

    return (
        <div className="space-y-0">
            {STEPS.map((step, idx) => {
                const isDone = idx < currentRank || (status === "resolved" && idx === 3);
                const isCurrent = idx === currentRank && status !== "resolved";
                const stepTime = timeByStatus.get(step.key);
                const isLast = idx === STEPS.length - 1;

                return (
                    <div key={step.key} className="flex gap-3">
                        <div className="flex flex-col items-center">
                            {isDone ? (
                                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#15803D] text-white">
                                    <Check className="h-3.5 w-3.5" />
                                </span>
                            ) : isCurrent ? (
                                <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-amber-500 bg-amber-50 text-amber-600">
                                    <Clock className="h-3.5 w-3.5" />
                                </span>
                            ) : (
                                <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-gray-300 bg-white" />
                            )}
                            {!isLast && (
                                <div
                                    className={`my-1 w-0.5 flex-1 min-h-[28px] ${
                                        idx < currentRank ? "bg-[#15803D]" : "bg-gray-200"
                                    }`}
                                />
                            )}
                        </div>
                        <div className="pb-5">
                            <p
                                className={`text-sm font-semibold ${
                                    isDone || isCurrent ? "text-[#1F2937]" : "text-gray-400"
                                }`}
                            >
                                {step.title}
                            </p>
                            <p className="text-xs text-[#6B7280]">
                                {stepTime
                                    ? formatDateTime(stepTime)
                                    : isCurrent
                                    ? "In review / active"
                                    : "Waiting"}
                            </p>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
