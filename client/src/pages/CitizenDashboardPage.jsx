import { LocateFixed, Plus } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import EmptyState from "../components/EmptyState";
import IncidentCard from "../components/IncidentCard";
import Loader from "../components/Loader";
import MapView from "../components/MapView";
import Pagination from "../components/Pagination";
import {
    useGetMyReportsQuery,
    useGetNearbyReportsQuery,
} from "../features/api/baseApi";
import { DEFAULT_CENTER } from "../utils/constants";

export default function CitizenDashboardPage() {
    const navigate = useNavigate();
    const [statusFilter, setStatusFilter] = useState("");
    const [page, setPage] = useState(1);

    const [nearbyCoords, setNearbyCoords] = useState(DEFAULT_CENTER);
    const [radius, setRadius] = useState(5);
    const [locStatus, setLocStatus] = useState("");

    const { data, isLoading, isError } = useGetMyReportsQuery({
        status: statusFilter,
        page,
        limit: 8,
    });

    const { data: nearbyData, isLoading: nearbyLoading } = useGetNearbyReportsQuery({
        lat: nearbyCoords[0],
        lng: nearbyCoords[1],
        radius,
    });

    const items = data?.items ?? [];
    const counts = data?.counts ?? { total: 0, pending: 0, approved: 0, in_progress: 0, resolved: 0, rejected: 0 };
    const pagination = data?.pagination;
    const nearbyItems = nearbyData?.items ?? [];

    const handleDetectNearby = () => {
        setLocStatus("");
        if (!navigator.geolocation) {
            setLocStatus("Geolocation is unavailable; showing Kochi city center.");
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => setNearbyCoords([pos.coords.latitude, pos.coords.longitude]),
            () => setLocStatus("Location permission denied; showing default area.")
        );
    };

    const summaryCards = [
        { label: "Total Reports", value: counts.total, tone: "text-[#1E3A5F]" },
        { label: "Pending", value: counts.pending, tone: "text-gray-700" },
        { label: "In Progress", value: counts.in_progress, tone: "text-amber-600" },
        { label: "Resolved", value: counts.resolved, tone: "text-[#15803D]" },
    ];

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-[#1F2937]">Citizen Dashboard</h1>
                    <p className="text-sm text-[#6B7280]">
                        Track your named submissions (anonymous reports are tracked using their Tracking ID).
                    </p>
                </div>
                <Link
                    to="/report"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D93025] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#B91C1C]"
                >
                    <Plus className="h-4 w-4" />
                    Report Incident
                </Link>
            </div>

            {/* Summary counts */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {summaryCards.map((card) => (
                    <div
                        key={card.label}
                        className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs"
                    >
                        <p className="text-xs font-medium text-[#6B7280]">{card.label}</p>
                        <p className={`mt-1 text-2xl font-bold ${card.tone}`}>{card.value}</p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                {/* My Reports */}
                <section className="space-y-4 xl:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-base font-semibold text-[#1F2937]">My Reports</h2>
                        <select
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setPage(1);
                            }}
                            aria-label="Filter my reports by status"
                            className="min-h-[38px] rounded-lg border border-gray-300 bg-white px-3 text-xs font-medium"
                        >
                            <option value="">All statuses</option>
                            <option value="pending">Pending Review</option>
                            <option value="approved">Verified</option>
                            <option value="in_progress">In Progress</option>
                            <option value="resolved">Resolved</option>
                            <option value="rejected">Rejected</option>
                        </select>
                    </div>

                    {isLoading ? (
                        <Loader label="Loading your reports..." />
                    ) : isError ? (
                        <EmptyState title="Could not load reports" description="Please refresh and try again." />
                    ) : items.length === 0 ? (
                        <EmptyState
                            title="No reports yet"
                            description="Your named incident reports will appear here. Anonymous reports are tracked separately via Tracking ID."
                            action={
                                <Link
                                    to="/report"
                                    className="inline-flex rounded-lg bg-[#1E3A5F] px-4 py-2 text-xs font-semibold text-white"
                                >
                                    Submit a report
                                </Link>
                            }
                        />
                    ) : (
                        <>
                            <div className="space-y-3">
                                {items.map((report) => (
                                    <IncidentCard
                                        key={report._id}
                                        report={report}
                                        onClick={() => navigate(`/citizen/reports/${report._id}`)}
                                    />
                                ))}
                            </div>
                            {pagination && (
                                <Pagination
                                    page={pagination.page}
                                    pages={pagination.pages}
                                    total={pagination.total}
                                    onPageChange={setPage}
                                />
                            )}
                        </>
                    )}
                </section>

                {/* Nearby Verified Incidents */}
                <section className="space-y-3 xl:col-span-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-base font-semibold text-[#1F2937]">Nearby Verified Incidents</h2>
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleDetectNearby}
                                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-gray-300 bg-white px-2.5 text-xs font-medium text-[#1E3A5F] hover:bg-gray-50"
                            >
                                <LocateFixed className="h-3.5 w-3.5" />
                                My GPS
                            </button>
                            <select
                                value={radius}
                                onChange={(e) => setRadius(Number(e.target.value))}
                                aria-label="Nearby radius"
                                className="min-h-[36px] rounded-lg border border-gray-300 bg-white px-2.5 text-xs font-medium"
                            >
                                <option value={1}>1 km</option>
                                <option value={5}>5 km</option>
                                <option value={10}>10 km</option>
                            </select>
                        </div>
                    </div>

                    {locStatus && <p className="text-xs text-amber-700">{locStatus}</p>}

                    <div className="rounded-xl border border-gray-200 bg-white p-2.5 shadow-xs">
                        <MapView
                            mode="display"
                            reports={nearbyItems}
                            center={nearbyCoords}
                            zoom={13}
                            heightClass="h-[260px]"
                        />
                    </div>

                    {nearbyLoading ? (
                        <Loader label="Checking nearby incidents..." />
                    ) : nearbyItems.length === 0 ? (
                        <EmptyState
                            title={`No verified incidents within ${radius} km`}
                            description="Try expanding the radius to 10 km."
                        />
                    ) : (
                        <div className="space-y-2.5">
                            {nearbyItems.slice(0, 4).map((item) => (
                                <IncidentCard key={item._id} report={item} />
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}
