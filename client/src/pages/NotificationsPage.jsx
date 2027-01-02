import { Bell, CheckCheck } from "lucide-react";
import { useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import EmptyState from "../components/EmptyState";
import Loader from "../components/Loader";
import {
    useGetNotificationsQuery,
    useMarkAllNotificationsReadMutation,
    useMarkNotificationReadMutation,
} from "../features/api/baseApi";
import { formatRelativeTime } from "../utils/format";

export default function NotificationsPage() {
    const user = useSelector((state) => state.auth.user);
    const navigate = useNavigate();
    const { data, isLoading } = useGetNotificationsQuery();
    const [markRead] = useMarkNotificationReadMutation();
    const [markAllRead, { isLoading: markingAll }] = useMarkAllNotificationsReadMutation();

    const items = data?.items ?? [];
    const unreadCount = data?.unreadCount ?? 0;

    const handleClick = async (item) => {
        if (!item.isRead) {
            await markRead(item._id);
        }
        if (!item.report) return;
        if (user?.role === "authority") navigate(`/authority/incidents/${item.report}`);
        else if (user?.role === "admin") navigate(`/admin`);
        else navigate(`/citizen/reports/${item.report}`);
    };

    return (
        <div className="mx-auto max-w-2xl space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h1 className="text-xl font-bold text-[#1F2937]">Notifications</h1>
                    <p className="text-xs text-[#6B7280]">{unreadCount} unread alert(s)</p>
                </div>
                {unreadCount > 0 && (
                    <button
                        type="button"
                        disabled={markingAll}
                        onClick={() => markAllRead()}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-xs font-semibold text-[#1E3A5F] hover:bg-gray-50"
                    >
                        <CheckCheck className="h-4 w-4" />
                        Mark all read
                    </button>
                )}
            </div>

            {isLoading ? (
                <Loader label="Loading notifications..." />
            ) : items.length === 0 ? (
                <EmptyState
                    icon={Bell}
                    title="You're all caught up"
                    description="Real-time alerts for report approvals and status updates will appear here."
                />
            ) : (
                <div className="divide-y divide-gray-200 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs">
                    {items.map((item) => (
                        <button
                            key={item._id}
                            type="button"
                            onClick={() => handleClick(item)}
                            className={`flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-gray-50 ${
                                item.isRead ? "bg-white" : "bg-blue-50/40"
                            }`}
                        >
                            <div>
                                <div className="flex items-center gap-2">
                                    {!item.isRead && (
                                        <span className="h-2 w-2 rounded-full bg-[#D93025]" />
                                    )}
                                    <p className="text-sm font-semibold text-[#1F2937]">{item.title}</p>
                                </div>
                                <p className="mt-0.5 text-xs text-[#6B7280]">{item.message}</p>
                            </div>
                            <span className="shrink-0 text-xs text-gray-400">
                                {formatRelativeTime(item.createdAt)}
                            </span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
