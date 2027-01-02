import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import Loader from "./components/Loader";
import ProtectedRoute from "./components/ProtectedRoute";
import RoleRoute from "./components/RoleRoute";
import ToastContainer from "./components/ToastContainer";
import { useSocket } from "./hooks/useSocket";
import DashboardLayout from "./layouts/DashboardLayout";
import PublicLayout from "./layouts/PublicLayout";

const AdminAllIncidentsPage = lazy(() => import("./pages/AdminAllIncidentsPage"));
const AdminCategoriesPage = lazy(() => import("./pages/AdminCategoriesPage"));
const AdminReviewPage = lazy(() => import("./pages/AdminReviewPage"));
const AdminStatsPage = lazy(() => import("./pages/AdminStatsPage"));
const AdminUsersPage = lazy(() => import("./pages/AdminUsersPage"));
const AuthorityDashboardPage = lazy(() => import("./pages/AuthorityDashboardPage"));
const AuthorityIncidentDetailPage = lazy(() => import("./pages/AuthorityIncidentDetailPage"));
const AuthorityIncidentsPage = lazy(() => import("./pages/AuthorityIncidentsPage"));
const CitizenDashboardPage = lazy(() => import("./pages/CitizenDashboardPage"));
const CitizenReportDetailPage = lazy(() => import("./pages/CitizenReportDetailPage"));
const HomePage = lazy(() => import("./pages/HomePage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const NotificationsPage = lazy(() => import("./pages/NotificationsPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const ReportIncidentPage = lazy(() => import("./pages/ReportIncidentPage"));
const TrackReportPage = lazy(() => import("./pages/TrackReportPage"));

function ScrollToTop() {
    const { pathname } = useLocation();
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);
    return null;
}

function AppShell() {
    useSocket();

    return (
        <>
            <ToastContainer />
            <ScrollToTop />
            <Suspense fallback={<Loader />}>
                <Routes>
                    <Route element={<PublicLayout />}>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/login" element={<LoginPage />} />
                        <Route path="/register" element={<RegisterPage />} />
                        <Route path="/report" element={<ReportIncidentPage />} />
                        <Route path="/track" element={<TrackReportPage />} />
                    </Route>

                    <Route
                        element={
                            <ProtectedRoute>
                                <DashboardLayout />
                            </ProtectedRoute>
                        }
                    >
                        <Route
                            path="/citizen"
                            element={
                                <RoleRoute roles={["citizen"]}>
                                    <CitizenDashboardPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/citizen/reports/:id"
                            element={
                                <RoleRoute roles={["citizen"]}>
                                    <CitizenReportDetailPage />
                                </RoleRoute>
                            }
                        />

                        <Route
                            path="/authority"
                            element={
                                <RoleRoute roles={["authority"]}>
                                    <AuthorityDashboardPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/authority/incidents"
                            element={
                                <RoleRoute roles={["authority"]}>
                                    <AuthorityIncidentsPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/authority/incidents/:id"
                            element={
                                <RoleRoute roles={["authority"]}>
                                    <AuthorityIncidentDetailPage />
                                </RoleRoute>
                            }
                        />

                        <Route
                            path="/admin"
                            element={
                                <RoleRoute roles={["admin"]}>
                                    <AdminReviewPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/admin/incidents"
                            element={
                                <RoleRoute roles={["admin"]}>
                                    <AdminAllIncidentsPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/admin/users"
                            element={
                                <RoleRoute roles={["admin"]}>
                                    <AdminUsersPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/admin/categories"
                            element={
                                <RoleRoute roles={["admin"]}>
                                    <AdminCategoriesPage />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/admin/stats"
                            element={
                                <RoleRoute roles={["admin"]}>
                                    <AdminStatsPage />
                                </RoleRoute>
                            }
                        />

                        <Route path="/notifications" element={<NotificationsPage />} />
                        <Route path="/profile" element={<ProfilePage />} />
                    </Route>

                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </Suspense>
        </>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <AppShell />
        </BrowserRouter>
    );
}
