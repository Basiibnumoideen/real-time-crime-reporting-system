import { getCategoryColor } from "../utils/constants";

export default function CategoryChip({ category }) {
    const name = category?.name || "Other";
    const color = getCategoryColor(category);
    return (
        <span
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium bg-white border-gray-200 text-gray-800"
        >
            <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: color }}
                aria-hidden="true"
            />
            {name}
        </span>
    );
}
