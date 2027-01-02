import {
    BarChart3,
    Bell,
    ClipboardCheck,
    FileText,
    FolderKanban,
    LayoutDashboard,
    ListFilter,
    Map,
    PlusCircle,
    Tag,
    User,
    Users,
    X,
} from "lucide-react";
import { useState } from "react";
import { useSelector } from "react-redux";
import { NavLink, Outlet } from "react-router-dom";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import { useGetAdminReportsQuery } from "../features/api/baseApi";

const ROLE_LINKS = {
    citizen: [
        { to: "/citizen", label: "My Reports", icon: LayoutDashboard, end: true },
        { to: "/report", label: "Report Incident", icon: PlusCircle },
        { to: "/track", label: "Track by ID", icon: FileText },
        { to: "/notifications", label: "Notifications", icon: Bell },
        { to: "/profile", label: "Profile", icon: User },
    ],
    authority: [
        { to: "/authority", label: "Live Map", icon: Map, end: true },
        { to: "/authority/incidents", label: "Incident List", icon: ListFilter },
        { to: "/notifications", label: "Notifications", icon: Bell },
        { to: "/profile", label: "Profile", icon: User },
    ],
    admin: [
        { to: "/admin", label: "Review Queue", icon: ClipboardCheck, end: true, badgeKey: "pending" },
        { to: "/admin/incidents", label: "All Incidents", icon: FolderKanban },
        { to: "/admin/users", label: "Users", icon: Users },
        { to: "/admin/categories", label: "Categories", icon: Tag },
        { to: "/admin/stats", label: "Statistics", icon: BarChart3 },
    ],
};

export default function DashboardLayout() {
    const user = useSelector((state) => state.auth.user);
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const { data: adminSummary } = useGetAdminReportsQuery(
        { status: "pending", limit: 1 },
        { skip: user?.role !== "admin" }
    );
    const pendingCount = adminSummary?.counts?.pending ?? 0;

    const links = ROLE_LINKS[user?.role] || ROLE_LINKS.citizen;

    const linkClass = ({ isActive }) =>
        `flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
            isActive
                ? "bg-white/15 text-white"
                : "text-blue-100 hover:bg-white/10 hover:text-white"
        }`;

    const SidebarContent = (
        <div className="flex h-full flex-col bg-[#1E3A5F] p-4 text-white">
            <div className="mb-4 flex items-center justify-between lg:hidden">
                <span className="text-sm font-semibold uppercase tracking-wider text-blue-200">
                    {user?.role} Menu
                </span>
                <button
                    type="button"
                    onClick={() => setSidebarOpen(false)}
                    className="rounded-lg p-1.5 hover:bg-white/10"
                    aria-label="Close sidebar"
                >
                    <X className="h-5 w-5" />
                </button>
            </div>
            <nav className="flex-1 space-y-1">
                {links.map((item) => {
                    const Icon = item.icon;
                    return (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.end}
                            onClick={() => setSidebarOpen(false)}
                            className={linkClass}
                        >
                            <span className="flex items-center gap-3">
                                <Icon className="h-4 w-4 shrink-0" />
                                {item.label}
                            </span>
                            {item.badgeKey === "pending" && pendingCount > 0 && (
                                <span className="rounded-full bg-[#D93025] px-2 py-0.5 text-xs font-bold text-white">
                                    {pendingCount}
                                </span>
                            )}
                        </NavLink>
                    );
                })}
            </nav>
            <div className="mt-6 rounded-lg bg-white/10 p-3 text-xs text-blue-100">
                <p className="font-semibold text-white">{user?.name}</p>
                <p className="mt-0.5 capitalize text-blue-200">{user?.role} account</p>
            </div>
        </div>
    );

    return (
        <div className="flex min-h-screen flex-col bg-[#F7F8FA]">
            <Navbar onToggleSidebar={() => setSidebarOpen((v) => !v)} />
            <div className="flex flex-1">
                <aside className="hidden w-60 shrink-0 lg:block">{SidebarContent}</aside>

                {sidebarOpen && (
                    <div className="fixed inset-0 z-50 flex lg:hidden">
                        <div className="w-64 shrink-0">{SidebarContent}</div>
                        <div
                            className="flex-1 bg-black/40"
                            onClick={() => setSidebarOpen(false)}
                        />
                    </div>
                )}

                <main className="min-w-0 flex-1 p-4 sm:p-6">
                    <Outlet />
                </main>
            </div>
            <Footer />
        </div>
    );
}
