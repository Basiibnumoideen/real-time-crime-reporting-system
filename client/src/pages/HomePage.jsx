import { LocateFixed, Plus, Search, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import EmptyState from "../components/EmptyState";
import IncidentCard from "../components/IncidentCard";
import Loader from "../components/Loader";
import MapView from "../components/MapView";
import Pagination from "../components/Pagination";
import {
    useGetCategoriesQuery,
    useGetNearbyReportsQuery,
    useGetPublicReportsQuery,
} from "../features/api/baseApi";
import { DEFAULT_CENTER } from "../utils/constants";

export default function HomePage() {
    const [days, setDays] = useState("");
    const [category, setCategory] = useState("");
    const [page, setPage] = useState(1);
    const [selectedReport, setSelectedReport] = useState(null);
    const [nearbyCoords, setNearbyCoords] = useState(null);
    const [radius, setRadius] = useState(5);
    const [locError, setLocError] = useState("");

    const { data: categories = [] } = useGetCategoriesQuery();
    const {
        data: publicData,
        isLoading: publicLoading,
        isError: publicError,
    } = useGetPublicReportsQuery(
        { days, category, page, limit: 12 },
        { skip: Boolean(nearbyCoords) }
    );

    const {
        data: nearbyData,
        isLoading: nearbyLoading,
        isError: nearbyError,
    } = useGetNearbyReportsQuery(
        {
            lat: nearbyCoords?.[0],
            lng: nearbyCoords?.[1],
            radius,
            category,
        },
        { skip: !nearbyCoords }
    );

    const items = nearbyCoords ? nearbyData?.items ?? [] : publicData?.items ?? [];
    const pagination = nearbyCoords ? null : publicData?.pagination;
    const isLoading = nearbyCoords ? nearbyLoading : publicLoading;
    const isError = nearbyCoords ? nearbyError : publicError;

    const handleNearbyToggle = () => {
        setLocError("");
        if (nearbyCoords) {
            setNearbyCoords(null);
            return;
        }
        if (!navigator.geolocation) {
            setLocError("Geolocation is not supported by your browser.");
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => setNearbyCoords([pos.coords.latitude, pos.coords.longitude]),
            () => setLocError("Location access denied. Showing all verified incidents.")
        );
    };

    const chipClass = (active) =>
        `shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition min-h-[36px] ${
            active
                ? "border-[#1E3A5F] bg-[#1E3A5F] text-white"
                : "border-gray-300 bg-white text-[#1F2937] hover:bg-gray-50"
        }`;

    return (
        <div className="mx-auto max-w-7xl px-4 py-6">
            {/* Hero strip */}
            <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs sm:p-6">
                <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl">
                            See something? Report it safely.
                        </h1>
                        <p className="mt-1 flex items-center gap-1.5 text-sm text-[#6B7280]">
                            <ShieldCheck className="h-4 w-4 text-[#15803D]" />
                            Anonymous reporting available. No account needed.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                        <Link
                            to="/report"
                            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#D93025] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#B91C1C]"
                        >
                            <Plus className="h-4 w-4" />
                            Report Incident
                        </Link>
                        <Link
                            to="/track"
                            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#1E3A5F] hover:bg-gray-50"
                        >
                            <Search className="h-4 w-4" />
                            Track Report
                        </Link>
                    </div>
                </div>

                {/* Filter bar */}
                <div className="mt-5 flex flex-wrap items-center gap-2 overflow-x-auto pb-1">
                    <button
                        type="button"
                        onClick={() => {
                            setDays("");
                            setPage(1);
                        }}
                        className={chipClass(days === "" && !nearbyCoords)}
                    >
                        All time
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setNearbyCoords(null);
                            setDays("1");
                            setPage(1);
                        }}
                        className={chipClass(days === "1" && !nearbyCoords)}
                    >
                        Last 24 h
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setNearbyCoords(null);
                            setDays("7");
                            setPage(1);
                        }}
                        className={chipClass(days === "7" && !nearbyCoords)}
                    >
                        7 days
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setNearbyCoords(null);
                            setDays("30");
                            setPage(1);
                        }}
                        className={chipClass(days === "30" && !nearbyCoords)}
                    >
                        30 days
                    </button>

                    <span className="mx-1 h-4 w-px bg-gray-200" aria-hidden="true" />

                    <button
                        type="button"
                        onClick={() => {
                            setCategory("");
                            setPage(1);
                        }}
                        className={chipClass(category === "")}
                    >
                        All categories
                    </button>
                    {categories.map((cat) => (
                        <button
                            key={cat._id}
                            type="button"
                            onClick={() => {
                                setCategory(cat._id);
                                setPage(1);
                            }}
                            className={chipClass(category === cat._id)}
                        >
                            {cat.name}
                        </button>
                    ))}

                    <span className="mx-1 h-4 w-px bg-gray-200" aria-hidden="true" />

                    <button
                        type="button"
                        onClick={handleNearbyToggle}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium min-h-[36px] ${
                            nearbyCoords
                                ? "border-[#D93025] bg-red-50 text-[#D93025]"
                                : "border-gray-300 bg-white text-[#1F2937] hover:bg-gray-50"
                        }`}
                    >
                        <LocateFixed className="h-3.5 w-3.5" />
                        {nearbyCoords ? "Clear nearby" : "Near me"}
                    </button>

                    {nearbyCoords && (
                        <select
                            value={radius}
                            onChange={(e) => setRadius(Number(e.target.value))}
                            aria-label="Nearby radius"
                            className="min-h-[36px] rounded-full border border-gray-300 bg-white px-3 text-xs font-medium"
                        >
                            <option value={1}>Within 1 km</option>
                            <option value={5}>Within 5 km</option>
                            <option value={10}>Within 10 km</option>
                        </select>
                    )}
                </div>
                {locError && <p className="mt-2 text-xs text-amber-700">{locError}</p>}
            </section>

            {/* Map + Recent Verified List */}
            <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7 xl:col-span-8">
                    <div className="rounded-2xl border border-gray-200 bg-white p-3 shadow-xs">
                        <div className="mb-2 flex items-center justify-between px-1">
                            <h2 className="text-sm font-semibold text-[#1F2937]">
                                Verified Incidents Map
                            </h2>
                            <span className="text-xs text-[#6B7280]">
                                Approximate area pins shown for privacy
                            </span>
                        </div>
                        <MapView
                            mode="display"
                            reports={items}
                            center={nearbyCoords || DEFAULT_CENTER}
                            zoom={nearbyCoords ? 13 : 12}
                            heightClass="h-[340px] sm:h-[460px] lg:h-[540px]"
                            selectedId={selectedReport?._id}
                            onSelectReport={setSelectedReport}
                        />
                    </div>
                </div>

                <div className="lg:col-span-5 xl:col-span-4">
                    <div className="flex items-center justify-between mb-3">
                        <h2 className="text-base font-semibold text-[#1F2937]">
                            {nearbyCoords ? `Verified near you (${radius} km)` : "Verified incidents"}
                        </h2>
                        <span className="text-xs font-medium text-[#6B7280]">
                            {pagination ? `${pagination.total} total` : `${items.length} found`}
                        </span>
                    </div>

                    {isLoading ? (
                        <Loader label="Loading verified incidents..." />
                    ) : isError ? (
                        <EmptyState
                            title="Unable to load incidents"
                            description="Please make sure the backend server is running and try again."
                        />
                    ) : items.length === 0 ? (
                        <EmptyState
                            title="No verified incidents found"
                            description="No verified incidents in this area for the selected period."
                            action={
                                (days || category || nearbyCoords) && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setDays("");
                                            setCategory("");
                                            setNearbyCoords(null);
                                            setPage(1);
                                        }}
                                        className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-[#1E3A5F] hover:bg-gray-50"
                                    >
                                        Clear filters
                                    </button>
                                )
                            }
                        />
                    ) : (
                        <div className="space-y-3">
                            {items.map((report) => (
                                <IncidentCard
                                    key={report._id}
                                    report={report}
                                    isSelected={selectedReport?._id === report._id}
                                    onClick={() => setSelectedReport(report)}
                                />
                            ))}
                            {pagination && (
                                <Pagination
                                    page={pagination.page}
                                    pages={pagination.pages}
                                    total={pagination.total}
                                    onPageChange={setPage}
                                />
                            )}
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
}
