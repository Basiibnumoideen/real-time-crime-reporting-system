import L from "leaflet";
import { Crosshair, Flame, Layers, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { DEFAULT_CENTER, getCategoryColor } from "../utils/constants";
import { formatRelativeTime } from "../utils/format";

const makeDotIcon = (color, { isSelected = false, isPulse = false, size = 18 } = {}) =>
    L.divIcon({
        className: "",
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
        html: `<div class="${isPulse ? "animate-pulse-ring" : ""}" style="
            width:${size}px;
            height:${size}px;
            border-radius:9999px;
            background:${color};
            border:${isSelected ? "3px solid #1E3A5F" : "2.5px solid #FFFFFF"};
            box-shadow:0 2px 6px rgba(0,0,0,0.35);
        "></div>`,
    });

const makeClusterIcon = (count) =>
    L.divIcon({
        className: "",
        iconSize: [34, 34],
        iconAnchor: [17, 17],
        html: `<div style="
            width:34px;
            height:34px;
            border-radius:9999px;
            background:#1E3A5F;
            color:#FFFFFF;
            border:3px solid #FFFFFF;
            box-shadow:0 2px 8px rgba(0,0,0,0.35);
            display:flex;
            align-items:center;
            justify-content:center;
            font-weight:700;
            font-size:13px;
        ">${count}</div>`,
    });

function MapViewSync({ center, zoom }) {
    const map = useMap();
    useEffect(() => {
        if (center && Array.isArray(center) && center.length === 2) {
            map.setView(center, zoom ?? map.getZoom(), { animate: true });
        }
    }, [center, zoom, map]);
    return null;
}

function ZoomWatcher({ onZoomChange }) {
    const map = useMapEvents({
        zoomend: () => onZoomChange(map.getZoom()),
    });
    return null;
}

function PickerClickHandler({ onPick }) {
    useMapEvents({
        click: (e) => {
            onPick(e.latlng.lat, e.latlng.lng);
        },
    });
    return null;
}

const getCoords = (report) => {
    const coords = report?.location?.coordinates || report?.approxLocation?.coordinates;
    if (!Array.isArray(coords) || coords.length !== 2) return null;
    return [coords[1], coords[0]]; // [lat, lng]
};

export default function MapView({
    mode = "display", // "display" | "picker" | "single"
    reports = [],
    center = DEFAULT_CENTER,
    zoom = 13,
    heightClass = "h-[360px]",
    selectedId = null,
    highlightIds = [],
    onSelectReport = null,
    onPickLocation = null,
    pickedPosition = null,
    showControls = false,
}) {
    const [currentZoom, setCurrentZoom] = useState(zoom);
    const [enableCluster, setEnableCluster] = useState(true);
    const [showHeatmap, setShowHeatmap] = useState(false);
    const [searchText, setSearchText] = useState("");
    const [locating, setLocating] = useState(false);
    const [searching, setSearching] = useState(false);
    const [mapError, setMapError] = useState("");
    const [flyCenter, setFlyCenter] = useState(center);

    const reverseGeocode = async (lat, lng) => {
        try {
            const res = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
            );
            const data = await res.json();
            const addr = data?.address || {};
            const area =
                addr.suburb ||
                addr.neighbourhood ||
                addr.town ||
                addr.city_district ||
                addr.city ||
                "";
            return { area, address: data?.display_name || "" };
        } catch {
            return { area: "", address: "" };
        }
    };

    const handlePick = async (lat, lng) => {
        const roundedLat = Number(lat.toFixed(5));
        const roundedLng = Number(lng.toFixed(5));
        setFlyCenter([roundedLat, roundedLng]);
        onPickLocation?.({ lat: roundedLat, lng: roundedLng });
        const geo = await reverseGeocode(roundedLat, roundedLng);
        if (geo.area || geo.address) {
            onPickLocation?.({ lat: roundedLat, lng: roundedLng, ...geo });
        }
    };

    const handleUseMyLocation = () => {
        setMapError("");
        if (!navigator.geolocation) {
            setMapError("Browser geolocation is not supported.");
            return;
        }
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                setLocating(false);
                await handlePick(pos.coords.latitude, pos.coords.longitude);
            },
            () => {
                setLocating(false);
                setMapError("Location permission denied. You can drag the pin or search your address.");
            },
            { enableHighAccuracy: true, timeout: 8000 }
        );
    };

    const handleAddressSearch = async () => {
        if (!searchText.trim()) return;
        setMapError("");
        setSearching(true);
        try {
            const res = await fetch(
                `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
                    searchText.trim()
                )}`
            );
            const results = await res.json();
            if (!results?.length) {
                setMapError("Address not found. Try a broader locality name or click the map.");
            } else {
                const hit = results[0];
                await handlePick(Number(hit.lat), Number(hit.lon));
            }
        } catch {
            setMapError("Address search unavailable. Click directly on the map to place the pin.");
        } finally {
            setSearching(false);
        }
    };

    const mappableReports = useMemo(
        () =>
            reports
                .map((r) => ({ report: r, pos: getCoords(r) }))
                .filter((item) => item.pos !== null),
        [reports]
    );

    const clusteredItems = useMemo(() => {
        if (mode !== "display" || !enableCluster || currentZoom >= 14) {
            return mappableReports.map((item) => ({ type: "single", ...item }));
        }
        const gridSize = currentZoom <= 11 ? 0.04 : 0.015;
        const buckets = new Map();
        for (const item of mappableReports) {
            const key = `${Math.round(item.pos[0] / gridSize)}_${Math.round(item.pos[1] / gridSize)}`;
            if (!buckets.has(key)) buckets.set(key, []);
            buckets.get(key).push(item);
        }
        const out = [];
        for (const group of buckets.values()) {
            if (group.length === 1) {
                out.push({ type: "single", ...group[0] });
            } else {
                const avgLat = group.reduce((s, g) => s + g.pos[0], 0) / group.length;
                const avgLng = group.reduce((s, g) => s + g.pos[1], 0) / group.length;
                out.push({
                    type: "cluster",
                    pos: [avgLat, avgLng],
                    count: group.length,
                    reports: group.map((g) => g.report),
                });
            }
        }
        return out;
    }, [mode, enableCluster, currentZoom, mappableReports]);

    const pickerCenter = pickedPosition || flyCenter || DEFAULT_CENTER;

    return (
        <div className="space-y-2.5">
            {mode === "picker" && (
                <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="flex flex-1 gap-2">
                        <div className="relative flex-1">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <input
                                type="text"
                                value={searchText}
                                onChange={(e) => setSearchText(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        e.preventDefault();
                                        handleAddressSearch();
                                    }
                                }}
                                placeholder="Search street, landmark, or area..."
                                className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white pl-9 pr-3 text-sm focus:border-[#1E3A5F] focus:outline-none"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={handleAddressSearch}
                            disabled={searching}
                            className="min-h-[44px] rounded-lg border border-gray-300 bg-white px-3.5 text-sm font-medium text-[#1F2937] hover:bg-gray-50 disabled:opacity-60"
                        >
                            {searching ? "Finding..." : "Find"}
                        </button>
                    </div>
                    <button
                        type="button"
                        onClick={handleUseMyLocation}
                        disabled={locating}
                        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-4 text-sm font-medium text-white hover:bg-[#162C49] disabled:opacity-60"
                    >
                        <Crosshair className="h-4 w-4" />
                        {locating ? "Locating..." : "Use my location"}
                    </button>
                </div>
            )}

            {mapError && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    {mapError}
                </p>
            )}

            <div className={`relative overflow-hidden rounded-xl border border-gray-200 bg-slate-100 ${heightClass}`}>
                {mode === "display" && showControls && (
                    <div className="absolute bottom-3 left-3 z-[400] flex flex-wrap gap-1.5">
                        <button
                            type="button"
                            onClick={() => setEnableCluster((v) => !v)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-sm ${
                                enableCluster
                                    ? "border-[#1E3A5F] bg-[#1E3A5F] text-white"
                                    : "border-gray-200 bg-white text-[#1F2937]"
                            }`}
                        >
                            <Layers className="h-3.5 w-3.5" />
                            Cluster: {enableCluster ? "On" : "Off"}
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowHeatmap((v) => !v)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium shadow-sm ${
                                showHeatmap
                                    ? "border-[#D93025] bg-[#D93025] text-white"
                                    : "border-gray-200 bg-white text-[#1F2937]"
                            }`}
                        >
                            <Flame className="h-3.5 w-3.5" />
                            Heatmap: {showHeatmap ? "On" : "Off"}
                        </button>
                    </div>
                )}

                <MapContainer
                    center={mode === "picker" ? pickerCenter : center}
                    zoom={zoom}
                    className="h-full w-full"
                    scrollWheelZoom
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <ZoomWatcher onZoomChange={setCurrentZoom} />

                    {mode === "picker" && (
                        <>
                            <MapViewSync center={pickerCenter} />
                            <PickerClickHandler onPick={handlePick} />
                            {pickedPosition && (
                                <Marker
                                    position={pickedPosition}
                                    draggable
                                    icon={makeDotIcon("#D93025", { isSelected: true, size: 22 })}
                                    eventHandlers={{
                                        dragend: (e) => {
                                            const { lat, lng } = e.target.getLatLng();
                                            handlePick(lat, lng);
                                        },
                                    }}
                                />
                            )}
                        </>
                    )}

                    {mode === "single" && (
                        <>
                            <MapViewSync center={center} zoom={15} />
                            <Marker
                                position={center}
                                icon={makeDotIcon("#D93025", { isSelected: true, size: 20 })}
                            />
                        </>
                    )}

                    {mode === "display" && (
                        <>
                            {selectedId && (
                                <MapViewSync
                                    center={
                                        mappableReports.find((m) => m.report._id === selectedId)?.pos
                                    }
                                />
                            )}

                            {showHeatmap &&
                                mappableReports.map(({ report, pos }) => (
                                    <Circle
                                        key={`heat-${report._id}`}
                                        center={pos}
                                        radius={report.severity === "high" ? 650 : 420}
                                        pathOptions={{
                                            stroke: false,
                                            fillColor:
                                                report.severity === "high" ? "#D93025" : "#F59E0B",
                                            fillOpacity: 0.22,
                                        }}
                                    />
                                ))}

                            {clusteredItems.map((item, idx) => {
                                if (item.type === "cluster") {
                                    return (
                                        <Marker
                                            key={`cluster-${idx}`}
                                            position={item.pos}
                                            icon={makeClusterIcon(item.count)}
                                            eventHandlers={{
                                                click: () => setFlyCenter(item.pos),
                                            }}
                                        >
                                            <Popup>
                                                <div className="text-xs">
                                                    <p className="font-semibold text-[#1E3A5F]">
                                                        {item.count} incidents in this area
                                                    </p>
                                                    <p className="mt-0.5 text-gray-600">
                                                        Zoom in to inspect individual pins.
                                                    </p>
                                                </div>
                                            </Popup>
                                        </Marker>
                                    );
                                }

                                const { report, pos } = item;
                                const isSelected = report._id === selectedId;
                                const isPulse = highlightIds.includes(report._id);
                                const color = getCategoryColor(report.category);

                                return (
                                    <Marker
                                        key={report._id}
                                        position={pos}
                                        icon={makeDotIcon(color, {
                                            isSelected,
                                            isPulse,
                                            size: isSelected ? 22 : 17,
                                        })}
                                        eventHandlers={{
                                            click: () => onSelectReport?.(report),
                                        }}
                                    >
                                        <Popup>
                                            <div className="min-w-[180px] space-y-1 text-xs">
                                                <p className="font-semibold text-[#1F2937]">
                                                    {report.title}
                                                </p>
                                                <p className="text-[#6B7280]">
                                                    {report.category?.name} · {report.area}
                                                </p>
                                                <p className="text-[#6B7280]">
                                                    {formatRelativeTime(report.createdAt)}
                                                </p>
                                            </div>
                                        </Popup>
                                    </Marker>
                                );
                            })}
                        </>
                    )}
                </MapContainer>
            </div>
        </div>
    );
}
