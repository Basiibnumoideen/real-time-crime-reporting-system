import { AlertTriangle, Bell, Info, X } from "lucide-react";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { dismissToast } from "../features/notifications/notificationsSlice";

export default function ToastContainer() {
    const toasts = useSelector((state) => state.notifications.toasts);
    const user = useSelector((state) => state.auth.user);
    const dispatch = useDispatch();
    const navigate = useNavigate();

    useEffect(() => {
        if (toasts.length === 0) return;
        const timers = toasts.map((t) =>
            setTimeout(() => dispatch(dismissToast(t.id)), 6000)
        );
        return () => timers.forEach(clearTimeout);
    }, [toasts, dispatch]);

    if (toasts.length === 0) return null;

    const handleOpen = (toast) => {
        dispatch(dismissToast(toast.id));
        if (!toast.reportId) return;
        if (user?.role === "authority") navigate(`/authority/incidents/${toast.reportId}`);
        else if (user?.role === "admin") navigate(`/admin`);
        else if (user?.role === "citizen") navigate(`/citizen/reports/${toast.reportId}`);
    };

    return (
        <div className="fixed right-4 top-20 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
            {toasts.map((toast) => {
                const isDanger = toast.variant === "danger";
                const isWarning = toast.variant === "warning";
                const Icon = isDanger ? AlertTriangle : isWarning ? Bell : Info;
                return (
                    <div
                        key={toast.id}
                        className={`flex items-start gap-3 rounded-xl border bg-white p-3.5 shadow-lg ${
                            isDanger
                                ? "border-red-200"
                                : isWarning
                                ? "border-amber-200"
                                : "border-blue-200"
                        }`}
                    >
                        <div
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                                isDanger
                                    ? "bg-red-50 text-[#D93025]"
                                    : isWarning
                                    ? "bg-amber-50 text-amber-600"
                                    : "bg-blue-50 text-blue-600"
                            }`}
                        >
                            <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-[#1F2937]">{toast.title}</p>
                            {toast.message && (
                                <p className="mt-0.5 text-xs text-[#6B7280] line-clamp-2">{toast.message}</p>
                            )}
                            {toast.reportId && (
                                <button
                                    type="button"
                                    onClick={() => handleOpen(toast)}
                                    className="mt-1.5 text-xs font-semibold text-[#1E3A5F] hover:underline"
                                >
                                    View details
                                </button>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => dispatch(dismissToast(toast.id))}
                            aria-label="Dismiss notification"
                            className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                );
            })}
        </div>
    );
}
