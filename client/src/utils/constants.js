export const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

export const API_ORIGIN = API_BASE_URL.startsWith("http")
    ? new URL(API_BASE_URL).origin
    : "";

export const DEFAULT_CENTER = [9.9675, 76.281]; // Kochi MG Road

export const STATUS_META = {
    pending: {
        label: "Pending Review",
        shortLabel: "Pending",
        bg: "bg-gray-100",
        text: "text-gray-700",
        border: "border-gray-300",
        dot: "#9CA3AF",
    },
    approved: {
        label: "Verified",
        shortLabel: "Verified",
        bg: "bg-blue-50",
        text: "text-blue-700",
        border: "border-blue-200",
        dot: "#2563EB",
    },
    in_progress: {
        label: "In Progress",
        shortLabel: "In Progress",
        bg: "bg-amber-50",
        text: "text-amber-800",
        border: "border-amber-200",
        dot: "#F59E0B",
    },
    resolved: {
        label: "Resolved",
        shortLabel: "Resolved",
        bg: "bg-emerald-50",
        text: "text-emerald-800",
        border: "border-emerald-200",
        dot: "#15803D",
    },
    rejected: {
        label: "Rejected",
        shortLabel: "Rejected",
        bg: "bg-red-50",
        text: "text-red-700",
        border: "border-red-200",
        dot: "#D93025",
    },
};

export const SEVERITY_META = {
    low: {
        label: "Low",
        bg: "bg-slate-100",
        text: "text-slate-700",
        border: "border-slate-200",
    },
    medium: {
        label: "Medium",
        bg: "bg-amber-50",
        text: "text-amber-800",
        border: "border-amber-200",
    },
    high: {
        label: "High severity",
        bg: "bg-red-600",
        text: "text-white",
        border: "border-red-700",
    },
};

export const CATEGORY_COLORS = {
    Theft: "#EA580C",
    Assault: "#991B1B",
    Vandalism: "#7C3AED",
    Harassment: "#DB2777",
    Traffic: "#0D9488",
    "Suspicious Activity": "#CA8A04",
    Other: "#475569",
};

export const getCategoryColor = (cat) =>
    cat?.color || CATEGORY_COLORS[cat?.name] || "#475569";

export const getDashboardPathByRole = (role) => {
    if (role === "admin") return "/admin";
    if (role === "authority") return "/authority";
    return "/citizen";
};
