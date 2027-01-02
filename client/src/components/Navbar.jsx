import { Bell, LogOut, Menu, Shield, User, X } from "lucide-react";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useGetNotificationsQuery, useMarkAllNotificationsReadMutation } from "../features/api/baseApi";
import { logout } from "../features/auth/authSlice";
import { getDashboardPathByRole } from "../utils/constants";
import { formatRelativeTime } from "../utils/format";

export default function Navbar({ onToggleSidebar = null }) {
    const { user, token } = useSelector((state) => state.auth);
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const [menuOpen, setMenuOpen] = useState(false);
    const [notifOpen, setNotifOpen] = useState(false);

    const { data: notifData } = useGetNotificationsQuery(undefined, { skip: !token });
    const [markAllRead] = useMarkAllNotificationsReadMutation();

    const unreadCount = notifData?.unreadCount ?? 0;
    const notifications = notifData?.items ?? [];

    const handleLogout = () => {
        dispatch(logout());
        setNotifOpen(false);
        setMenuOpen(false);
        navigate("/");
    };

    const navLinkClass = ({ isActive }) =>
        `rounded-lg px-3 py-2 text-sm font-medium transition ${
            isActive
                ? "bg-white/15 text-white"
                : "text-blue-100 hover:bg-white/10 hover:text-white"
        }`;

    return (
        <header className="sticky top-0 z-40 border-b border-[#162C49] bg-[#1E3A5F] text-white shadow-sm">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
                <div className="flex items-center gap-2.5">
                    {onToggleSidebar && (
                        <button
                            type="button"
                            onClick={onToggleSidebar}
                            aria-label="Toggle navigation sidebar"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10 lg:hidden"
                        >
                            <Menu className="h-5 w-5" />
                        </button>
                    )}
                    <Link to="/" className="flex items-center gap-2 font-bold tracking-tight">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
                            <Shield className="h-5 w-5 text-white" />
                        </span>
                        <span className="text-lg">SafeWatch</span>
                    </Link>
                    {user?.role && user.role !== "citizen" && (
                        <span className="hidden rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold capitalize sm:inline-block">
                            {user.role}
                        </span>
                    )}
                </div>

                <nav className="hidden items-center gap-1 md:flex">
                    <NavLink to="/" end className={navLinkClass}>
                        Public Map
                    </NavLink>
                    <NavLink to="/track" className={navLinkClass}>
                        Track Report
                    </NavLink>
                    <NavLink to="/report" className={navLinkClass}>
                        Report Incident
                    </NavLink>
                    {user && (
                        <NavLink to={getDashboardPathByRole(user.role)} className={navLinkClass}>
                            Dashboard
                        </NavLink>
                    )}
                </nav>

                <div className="flex items-center gap-2">
                    {user ? (
                        <>
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setNotifOpen((v) => !v)}
                                    aria-label="Notifications"
                                    className="relative flex h-10 w-10 items-center justify-center rounded-lg hover:bg-white/10"
                                >
                                    <Bell className="h-5 w-5" />
                                    {unreadCount > 0 && (
                                        <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#D93025] px-1 text-[10px] font-bold">
                                            {unreadCount > 9 ? "9+" : unreadCount}
                                        </span>
                                    )}
                                </button>

                                {notifOpen && (
                                    <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-gray-200 bg-white text-[#1F2937] shadow-xl">
                                        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                                            <span className="text-sm font-semibold">Notifications</span>
                                            {unreadCount > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={() => markAllRead()}
                                                    className="text-xs font-medium text-[#1E3A5F] hover:underline"
                                                >
                                                    Mark all read
                                                </button>
                                            )}
                                        </div>
                                        <div className="max-h-72 divide-y divide-gray-100 overflow-y-auto">
                                            {notifications.length === 0 ? (
                                                <p className="px-4 py-6 text-center text-xs text-[#6B7280]">
                                                    No notifications yet.
                                                </p>
                                            ) : (
                                                notifications.slice(0, 6).map((n) => (
                                                    <div
                                                        key={n._id}
                                                        className={`px-4 py-2.5 text-xs ${
                                                            n.isRead ? "bg-white" : "bg-blue-50/50"
                                                        }`}
                                                    >
                                                        <p className="font-semibold text-[#1F2937]">{n.title}</p>
                                                        <p className="mt-0.5 text-[#6B7280]">{n.message}</p>
                                                        <p className="mt-1 text-[11px] text-gray-400">
                                                            {formatRelativeTime(n.createdAt)}
                                                        </p>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                        <Link
                                            to="/notifications"
                                            onClick={() => setNotifOpen(false)}
                                            className="block border-t border-gray-100 bg-gray-50 py-2.5 text-center text-xs font-semibold text-[#1E3A5F] hover:bg-gray-100"
                                        >
                                            View all notifications
                                        </Link>
                                    </div>
                                )}
                            </div>

                            <Link
                                to="/profile"
                                className="hidden items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-sm font-medium hover:bg-white/20 sm:inline-flex"
                            >
                                <User className="h-4 w-4" />
                                <span className="max-w-[120px] truncate">{user.name}</span>
                            </Link>

                            <button
                                type="button"
                                onClick={handleLogout}
                                title="Log out"
                                className="inline-flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-blue-100 hover:bg-white/10 hover:text-white"
                            >
                                <LogOut className="h-4 w-4" />
                                <span className="hidden sm:inline">Logout</span>
                            </button>
                        </>
                    ) : (
                        <div className="hidden items-center gap-2 sm:flex">
                            <Link
                                to="/login"
                                className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-[#1E3A5F] hover:bg-blue-50"
                            >
                                Login
                            </Link>
                            <Link
                                to="/register"
                                className="rounded-lg border border-white/30 px-3.5 py-2 text-sm font-medium text-white hover:bg-white/10"
                            >
                                Register
                            </Link>
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={() => setMenuOpen((v) => !v)}
                        aria-label="Toggle mobile menu"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg hover:bg-white/10 md:hidden"
                    >
                        {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                    </button>
                </div>
            </div>

            {menuOpen && (
                <div className="border-t border-white/15 bg-[#162C49] px-4 py-3 md:hidden">
                    <div className="flex flex-col gap-1">
                        <Link to="/" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-white/10">
                            Public Map
                        </Link>
                        <Link to="/track" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-white/10">
                            Track Report
                        </Link>
                        <Link to="/report" onClick={() => setMenuOpen(false)} className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-white/10">
                            Report Incident
                        </Link>
                        {user ? (
                            <>
                                <Link
                                    to={getDashboardPathByRole(user.role)}
                                    onClick={() => setMenuOpen(false)}
                                    className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-white/10"
                                >
                                    Dashboard
                                </Link>
                                <Link
                                    to="/profile"
                                    onClick={() => setMenuOpen(false)}
                                    className="rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-white/10"
                                >
                                    Profile ({user.name})
                                </Link>
                            </>
                        ) : (
                            <div className="mt-2 flex gap-2">
                                <Link
                                    to="/login"
                                    onClick={() => setMenuOpen(false)}
                                    className="flex-1 rounded-lg bg-white py-2.5 text-center text-sm font-semibold text-[#1E3A5F]"
                                >
                                    Login
                                </Link>
                                <Link
                                    to="/register"
                                    onClick={() => setMenuOpen(false)}
                                    className="flex-1 rounded-lg border border-white/30 py-2.5 text-center text-sm font-medium text-white"
                                >
                                    Register
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
}
