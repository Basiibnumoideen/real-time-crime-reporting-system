import { Inbox } from "lucide-react";

export default function EmptyState({
    title = "No items found",
    description = "Try adjusting your filters or check back shortly.",
    action = null,
    icon: Icon = Inbox,
}) {
    return (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-[#1E3A5F]">
                <Icon className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-[#1F2937]">{title}</h3>
            <p className="mt-1 max-w-md text-sm text-[#6B7280]">{description}</p>
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}
