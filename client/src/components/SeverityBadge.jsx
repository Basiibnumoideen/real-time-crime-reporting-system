import { SEVERITY_META } from "../utils/constants";

export default function SeverityBadge({ severity }) {
    const meta = SEVERITY_META[severity] || SEVERITY_META.medium;
    return (
        <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${meta.bg} ${meta.text} ${meta.border}`}
        >
            {meta.label}
        </span>
    );
}
