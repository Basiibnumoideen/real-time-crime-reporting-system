import { STATUS_META } from "../utils/constants";

export default function StatusBadge({ status, short = false }) {
    const meta = STATUS_META[status] || STATUS_META.pending;
    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.bg} ${meta.text} ${meta.border}`}
        >
            <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: meta.dot }}
                aria-hidden="true"
            />
            {short ? meta.shortLabel : meta.label}
        </span>
    );
}
