import {
    AlertTriangle,
    ArrowLeft,
    ArrowRight,
    Check,
    CheckCircle2,
    Copy,
    Lock,
    MapPin,
    Shield,
} from "lucide-react";
import { useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import Loader from "../components/Loader";
import MapView from "../components/MapView";
import MediaUploader from "../components/MediaUploader";
import { useCreateReportMutation, useGetCategoriesQuery } from "../features/api/baseApi";
import { DEFAULT_CENTER } from "../utils/constants";
import { getErrorMessage } from "../utils/format";

const toLocalDatetimeInput = (date = new Date()) => {
    const pad = (n) => String(n).padStart(2, "0");
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
        date.getHours()
    )}:${pad(date.getMinutes())}`;
};

export default function ReportIncidentPage() {
    const user = useSelector((state) => state.auth.user);
    const { data: categories = [], isLoading: catLoading } = useGetCategoriesQuery();
    const [createReport, { isLoading: submitting }] = useCreateReportMutation();

    const [step, setStep] = useState(1);
    const [pickedCoords, setPickedCoords] = useState(DEFAULT_CENTER);
    const [hasPickedPin, setHasPickedPin] = useState(false);
    const [area, setArea] = useState("");
    const [address, setAddress] = useState("");

    const [category, setCategory] = useState("");
    const [severity, setSeverity] = useState("medium");
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [incidentAt, setIncidentAt] = useState(() => toLocalDatetimeInput());

    const [photos, setPhotos] = useState([]);
    const [video, setVideo] = useState(null);
    const [isAnonymous, setIsAnonymous] = useState(!user);

    const [stepError, setStepError] = useState("");
    const [result, setResult] = useState(null);
    const [copied, setCopied] = useState(false);

    const activeCategory = category || categories[0]?._id || "";
    const effectiveAnonymous = user ? isAnonymous : true;

    const handlePickLocation = ({ lat, lng, area: geoArea, address: geoAddress }) => {
        setPickedCoords([lat, lng]);
        setHasPickedPin(true);
        if (geoArea && !area.trim()) setArea(geoArea);
        if (geoAddress && !address.trim()) setAddress(geoAddress);
    };

    const nextStep = () => {
        setStepError("");
        if (step === 1) {
            if (!area.trim() || !address.trim()) {
                setStepError("Please enter both the locality/area and full address.");
                return;
            }
            setStep(2);
        } else if (step === 2) {
            if (!activeCategory) {
                setStepError("Please choose a category.");
                return;
            }
            if (!title.trim()) {
                setStepError("Please enter an incident title.");
                return;
            }
            if (!description.trim()) {
                setStepError("Please describe what happened.");
                return;
            }
            if (!incidentAt || new Date(incidentAt).getTime() > Date.now() + 5 * 60 * 1000) {
                setStepError("Please enter a valid incident date and time (not in the future).");
                return;
            }
            setStep(3);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setStepError("");

        try {
            const formData = new FormData();
            formData.append("title", title.trim());
            formData.append("category", activeCategory);
            formData.append("description", description.trim());
            formData.append("incidentAt", new Date(incidentAt).toISOString());
            formData.append("severity", severity);
            formData.append("area", area.trim());
            formData.append("address", address.trim());
            formData.append("isAnonymous", String(effectiveAnonymous));

            if (hasPickedPin && pickedCoords) {
                formData.append("lat", String(pickedCoords[0]));
                formData.append("lng", String(pickedCoords[1]));
            }

            photos.forEach((file) => formData.append("photos", file));
            if (video) formData.append("video", video);

            const res = await createReport(formData).unwrap();
            setResult(res);
        } catch (err) {
            setStepError(getErrorMessage(err, "Could not submit your report. Please check all fields."));
        }
    };

    const copyTrackingId = async () => {
        if (!result?.trackingId) return;
        try {
            await navigator.clipboard.writeText(result.trackingId);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        } catch {
            // ignore clipboard errors
        }
    };

    if (result) {
        const selectedCat = categories.find((c) => c._id === activeCategory);
        return (
            <div className="mx-auto max-w-lg px-4 py-8">
                <div className="rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm sm:p-8">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-[#15803D]">
                        <CheckCircle2 className="h-8 w-8" />
                    </div>
                    <h1 className="mt-4 text-2xl font-bold text-[#1F2937]">Report submitted</h1>
                    <p className="mt-1.5 text-sm text-[#6B7280]">
                        {result.trackingId
                            ? "An admin will review it shortly. Because you reported anonymously, this tracking ID is the only way to follow it."
                            : "An admin will review your report shortly. You can follow its status anytime in My Reports."}
                    </p>

                    {result.trackingId && (
                        <>
                            <div className="mt-6 rounded-xl border-2 border-dashed border-[#1E3A5F]/40 bg-slate-50 p-5">
                                <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                                    Your Tracking ID
                                </p>
                                <p className="mt-1.5 font-mono text-3xl font-bold tracking-widest text-[#1E3A5F]">
                                    {result.trackingId}
                                </p>
                                <button
                                    type="button"
                                    onClick={copyTrackingId}
                                    className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-4 py-1.5 text-xs font-semibold text-[#1F2937] hover:bg-gray-50"
                                >
                                    {copied ? <Check className="h-4 w-4 text-[#15803D]" /> : <Copy className="h-4 w-4" />}
                                    {copied ? "Copied!" : "Copy ID"}
                                </button>
                            </div>

                            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-left text-xs text-amber-900">
                                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                                <span>
                                    Save or screenshot this ID now. Only a secure hash is stored, so it cannot be recovered later.
                                </span>
                            </div>
                        </>
                    )}

                    <div className="mt-6 space-y-2 rounded-xl border border-gray-100 bg-gray-50 p-4 text-left text-sm">
                        <div className="flex justify-between">
                            <span className="text-[#6B7280]">Category</span>
                            <span className="font-medium text-[#1F2937]">
                                {selectedCat?.name || "Incident"} · {severity}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-[#6B7280]">Location</span>
                            <span className="font-medium text-[#1F2937]">{area}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-[#6B7280]">Evidence</span>
                            <span className="font-medium text-[#1F2937]">
                                {photos.length} photo{photos.length === 1 ? "" : "s"}
                                {video ? ", 1 video" : ""}
                            </span>
                        </div>
                    </div>

                    <div className="mt-6 flex flex-col gap-2.5">
                        {result.trackingId ? (
                            <Link
                                to={`/track?id=${encodeURIComponent(result.trackingId)}`}
                                className="flex min-h-[44px] items-center justify-center rounded-xl bg-[#1E3A5F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#162C49]"
                            >
                                Track this report
                            </Link>
                        ) : (
                            <Link
                                to="/citizen"
                                className="flex min-h-[44px] items-center justify-center rounded-xl bg-[#1E3A5F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#162C49]"
                            >
                                Go to My Reports
                            </Link>
                        )}
                        <Link
                            to="/"
                            className="flex min-h-[44px] items-center justify-center rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-[#1F2937] hover:bg-gray-50"
                        >
                            Back to Home
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const selectedCategoryObj = categories.find((c) => c._id === activeCategory);

    return (
        <div className="mx-auto max-w-2xl px-4 py-6">
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-5">
                    <h1 className="text-xl font-bold text-[#1F2937] sm:text-2xl">Report Incident</h1>
                    <p className="mt-0.5 text-xs text-[#6B7280]">
                        Step {step} of 3 · Reports are reviewed before appearing publicly
                    </p>

                    {/* 3-step progress bar */}
                    <div className="mt-4 grid grid-cols-3 gap-2">
                        {[
                            { num: 1, label: "1 Location" },
                            { num: 2, label: "2 Details" },
                            { num: 3, label: "3 Evidence" },
                        ].map((s) => (
                            <div key={s.num}>
                                <div
                                    className={`h-1.5 rounded-full transition ${
                                        step >= s.num ? "bg-[#1E3A5F]" : "bg-gray-200"
                                    }`}
                                />
                                <p
                                    className={`mt-1.5 text-xs font-medium ${
                                        step === s.num ? "text-[#1E3A5F]" : "text-[#6B7280]"
                                    }`}
                                >
                                    {s.label}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>

                {stepError && (
                    <div
                        role="alert"
                        className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-[#D93025]"
                    >
                        {stepError}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    {step === 1 && (
                        <div className="space-y-4">
                            <MapView
                                mode="picker"
                                pickedPosition={pickedCoords}
                                onPickLocation={handlePickLocation}
                                heightClass="h-[260px] sm:h-[300px]"
                            />

                            <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-[#6B7280]">
                                <MapPin className="h-4 w-4 shrink-0 text-[#D93025]" />
                                {hasPickedPin ? (
                                    <span>
                                        Pin selected: {pickedCoords[0].toFixed(4)}° N, {pickedCoords[1].toFixed(4)}° E
                                    </span>
                                ) : (
                                    <span>Click the map, drag the pin, or tap "Use my location" (optional coordinates).</span>
                                )}
                            </div>

                            <div>
                                <label htmlFor="rep-area" className="mb-1 block text-sm font-medium text-[#1F2937]">
                                    Locality / Area <span className="text-xs text-[#6B7280]">(shown on public map)</span>
                                </label>
                                <input
                                    id="rep-area"
                                    type="text"
                                    value={area}
                                    onChange={(e) => setArea(e.target.value)}
                                    placeholder="e.g., MG Road, North Bridge, Market Road"
                                    maxLength={120}
                                    className="min-h-[44px] w-full rounded-lg border border-gray-300 px-3 text-sm focus:border-[#1E3A5F] focus:outline-none"
                                />
                            </div>

                            <div>
                                <label htmlFor="rep-address" className="mb-1 block text-sm font-medium text-[#1F2937]">
                                    Exact address or landmark{" "}
                                    <span className="text-xs text-[#6B7280]">(authorities only)</span>
                                </label>
                                <input
                                    id="rep-address"
                                    type="text"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    placeholder="Near MG Road bus stop, opposite Metro Pillar 712"
                                    maxLength={250}
                                    className="min-h-[44px] w-full rounded-lg border border-gray-300 px-3 text-sm focus:border-[#1E3A5F] focus:outline-none"
                                />
                            </div>

                            <div className="flex justify-end pt-2">
                                <button
                                    type="button"
                                    onClick={nextStep}
                                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1E3A5F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#162C49]"
                                >
                                    Next: Details
                                    <ArrowRight className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-4">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-[#1F2937]">Category</label>
                                {catLoading ? (
                                    <Loader label="Loading categories..." />
                                ) : (
                                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                        {categories.map((cat) => {
                                            const active = activeCategory === cat._id;
                                            return (
                                                <button
                                                    key={cat._id}
                                                    type="button"
                                                    onClick={() => setCategory(cat._id)}
                                                    className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-medium transition ${
                                                        active
                                                            ? "border-[#1E3A5F] bg-blue-50/70 text-[#1E3A5F]"
                                                            : "border-gray-200 bg-white text-[#1F2937] hover:bg-gray-50"
                                                    }`}
                                                >
                                                    <span
                                                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                                                        style={{ backgroundColor: cat.color || "#475569" }}
                                                    />
                                                    <span className="truncate">{cat.name}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-[#1F2937]">Severity</label>
                                <div className="grid grid-cols-3 gap-2 rounded-xl bg-gray-100 p-1">
                                    {["low", "medium", "high"].map((level) => (
                                        <button
                                            key={level}
                                            type="button"
                                            onClick={() => setSeverity(level)}
                                            className={`min-h-[40px] rounded-lg text-sm font-semibold capitalize transition ${
                                                severity === level
                                                    ? level === "high"
                                                        ? "bg-[#D93025] text-white shadow-xs"
                                                        : "bg-white text-[#1E3A5F] shadow-xs"
                                                    : "text-[#6B7280] hover:text-[#1F2937]"
                                            }`}
                                        >
                                            {level}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label htmlFor="rep-title" className="mb-1 block text-sm font-medium text-[#1F2937]">
                                    Title
                                </label>
                                <input
                                    id="rep-title"
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="e.g., Chain snatching at bus stop"
                                    maxLength={140}
                                    className="min-h-[44px] w-full rounded-lg border border-gray-300 px-3 text-sm focus:border-[#1E3A5F] focus:outline-none"
                                />
                            </div>

                            <div>
                                <div className="mb-1 flex items-center justify-between">
                                    <label htmlFor="rep-desc" className="text-sm font-medium text-[#1F2937]">
                                        What happened?
                                    </label>
                                    <span className="text-xs text-[#6B7280]">{description.length} / 500</span>
                                </div>
                                <textarea
                                    id="rep-desc"
                                    rows={4}
                                    maxLength={500}
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Describe what happened, people or vehicles involved, and direction taken..."
                                    className="w-full rounded-lg border border-gray-300 p-3 text-sm focus:border-[#1E3A5F] focus:outline-none"
                                />
                            </div>

                            <div>
                                <label htmlFor="rep-time" className="mb-1 block text-sm font-medium text-[#1F2937]">
                                    Date and time of incident
                                </label>
                                <input
                                    id="rep-time"
                                    type="datetime-local"
                                    max={toLocalDatetimeInput()}
                                    value={incidentAt}
                                    onChange={(e) => setIncidentAt(e.target.value)}
                                    className="min-h-[44px] w-full rounded-lg border border-gray-300 px-3 text-sm focus:border-[#1E3A5F] focus:outline-none"
                                />
                            </div>

                            <div className="flex justify-between gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setStep(1)}
                                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-[#1F2937] hover:bg-gray-50"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                    Back
                                </button>
                                <button
                                    type="button"
                                    onClick={nextStep}
                                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#1E3A5F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#162C49]"
                                >
                                    Next: Add evidence
                                    <ArrowRight className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-5">
                            <MediaUploader
                                photos={photos}
                                setPhotos={setPhotos}
                                video={video}
                                setVideo={setVideo}
                            />

                            {/* Anonymous Toggle */}
                            <div className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 bg-slate-50 p-4">
                                <div className="flex items-start gap-3">
                                    <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[#1E3A5F]" />
                                    <div>
                                        <p className="text-sm font-semibold text-[#1F2937]">
                                            Report anonymously
                                        </p>
                                        <p className="text-xs text-[#6B7280]">
                                            {user
                                                ? isAnonymous
                                                    ? "Your name and account ID will NOT be saved with this report."
                                                    : `Submitted under your account (${user.name}).`
                                                : "Locked on because you are not logged in. No identity or IP is saved."}
                                        </p>
                                    </div>
                                </div>
                                {user ? (
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={isAnonymous}
                                        onClick={() => setIsAnonymous((v) => !v)}
                                        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition ${
                                            isAnonymous ? "bg-[#1E3A5F]" : "bg-gray-300"
                                        }`}
                                    >
                                        <span
                                            className={`inline-block h-5 w-5 transform rounded-full bg-white transition ${
                                                isAnonymous ? "translate-x-6" : "translate-x-1"
                                            }`}
                                        />
                                    </button>
                                ) : (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#1E3A5F] px-2.5 py-1 text-xs font-semibold text-white">
                                        <Lock className="h-3 w-3" />
                                        On
                                    </span>
                                )}
                            </div>

                            {/* Review summary */}
                            <div className="rounded-xl border border-gray-200 bg-white p-4 text-sm">
                                <h2 className="font-semibold text-[#1F2937]">Summary</h2>
                                <dl className="mt-2 space-y-1.5 text-xs">
                                    <div className="flex justify-between gap-2">
                                        <dt className="text-[#6B7280]">Title</dt>
                                        <dd className="font-medium text-[#1F2937] text-right">{title}</dd>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <dt className="text-[#6B7280]">Category & Severity</dt>
                                        <dd className="font-medium text-[#1F2937] capitalize">
                                            {selectedCategoryObj?.name} · {severity}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <dt className="text-[#6B7280]">Location</dt>
                                        <dd className="font-medium text-[#1F2937] text-right">{area}</dd>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <dt className="text-[#6B7280]">Mode</dt>
                                        <dd className="font-medium text-[#1F2937]">
                                            {isAnonymous || !user ? "Anonymous (tracking ID issued)" : "Named citizen report"}
                                        </dd>
                                    </div>
                                </dl>
                            </div>

                            <div className="flex justify-between gap-3 pt-1">
                                <button
                                    type="button"
                                    onClick={() => setStep(2)}
                                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-[#1F2937] hover:bg-gray-50"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                    Back
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[#D93025] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#B91C1C] disabled:opacity-60 sm:flex-none"
                                >
                                    {submitting ? "Submitting..." : "Submit Report"}
                                </button>
                            </div>
                        </div>
                    )}
                </form>
            </div>
        </div>
    );
}
