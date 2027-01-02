import { Film, ImagePlus, ShieldCheck, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const MAX_PHOTOS = 3;
const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
const MAX_VIDEO_SIZE = 20 * 1024 * 1024;

export default function MediaUploader({ photos, setPhotos, video, setVideo }) {
    const [error, setError] = useState("");

    const previews = useMemo(
        () =>
            photos.map((file) => ({
                name: file.name,
                size: file.size,
                url: URL.createObjectURL(file),
            })),
        [photos]
    );

    useEffect(() => {
        return () => previews.forEach((item) => URL.revokeObjectURL(item.url));
    }, [previews]);

    const handlePhotoAdd = (filesList) => {
        setError("");
        const incoming = Array.from(filesList || []);
        const valid = [];

        for (const file of incoming) {
            if (!["image/jpeg", "image/jpg", "image/png"].includes(file.type)) {
                setError("Only JPG or PNG photos are supported.");
                continue;
            }
            if (file.size > MAX_PHOTO_SIZE) {
                setError(`"${file.name}" exceeds the 5 MB photo limit.`);
                continue;
            }
            valid.push(file);
        }

        const merged = [...photos, ...valid].slice(0, MAX_PHOTOS);
        if (photos.length + valid.length > MAX_PHOTOS) {
            setError(`Maximum ${MAX_PHOTOS} photos allowed per report.`);
        }
        setPhotos(merged);
    };

    const handleVideoAdd = (file) => {
        setError("");
        if (!file) return;
        if (file.type !== "video/mp4") {
            setError("Only MP4 videos are supported.");
            return;
        }
        if (file.size > MAX_VIDEO_SIZE) {
            setError("Video must be 20 MB or smaller.");
            return;
        }
        setVideo(file);
    };

    return (
        <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-lg border border-blue-100 bg-blue-50/70 p-3 text-xs text-[#1E3A5F]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                <span>
                    Privacy protection: EXIF GPS/camera metadata is automatically stripped from all uploaded photos before storage.
                </span>
            </div>

            <div>
                <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-sm font-medium text-[#1F2937]">
                        Photos ({photos.length}/{MAX_PHOTOS})
                    </label>
                    <span className="text-xs text-[#6B7280]">JPG or PNG · max 5 MB each</span>
                </div>

                <label className="flex min-h-[104px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50/70 p-4 text-center transition hover:border-[#1E3A5F] hover:bg-blue-50/20">
                    <ImagePlus className="h-6 w-6 text-[#1E3A5F]" />
                    <span className="mt-1.5 text-sm font-medium text-[#1F2937]">
                        Tap to attach photos
                    </span>
                    <span className="text-xs text-[#6B7280]">Optional evidence images</span>
                    <input
                        type="file"
                        accept="image/jpeg,image/png"
                        multiple
                        className="sr-only"
                        disabled={photos.length >= MAX_PHOTOS}
                        onChange={(e) => {
                            handlePhotoAdd(e.target.files);
                            e.target.value = "";
                        }}
                    />
                </label>

                {previews.length > 0 && (
                    <div className="mt-3 grid grid-cols-3 gap-2.5">
                        {previews.map((item, idx) => (
                            <div
                                key={`${item.name}-${idx}`}
                                className="group relative overflow-hidden rounded-lg border border-gray-200 bg-white"
                            >
                                <img
                                    src={item.url}
                                    alt={`Evidence preview ${idx + 1}`}
                                    className="h-24 w-full object-cover"
                                />
                                <button
                                    type="button"
                                    onClick={() => setPhotos(photos.filter((_, i) => i !== idx))}
                                    aria-label={`Remove ${item.name}`}
                                    className="absolute right-1.5 top-1.5 rounded-full bg-black/70 p-1.5 text-white hover:bg-[#D93025]"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div>
                <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-sm font-medium text-[#1F2937]">
                        Short Video ({video ? "1/1" : "0/1"})
                    </label>
                    <span className="text-xs text-[#6B7280]">MP4 · max 20 MB</span>
                </div>

                {!video ? (
                    <label className="flex min-h-[68px] cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-dashed border-gray-300 bg-gray-50/70 px-4 py-3 text-sm text-[#1F2937] transition hover:border-[#1E3A5F]">
                        <Film className="h-5 w-5 text-[#1E3A5F]" />
                        <span>Attach MP4 video clip (optional)</span>
                        <input
                            type="file"
                            accept="video/mp4"
                            className="sr-only"
                            onChange={(e) => {
                                handleVideoAdd(e.target.files?.[0]);
                                e.target.value = "";
                            }}
                        />
                    </label>
                ) : (
                    <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-3.5 py-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                            <Film className="h-5 w-5 shrink-0 text-[#1E3A5F]" />
                            <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-[#1F2937]">{video.name}</p>
                                <p className="text-xs text-[#6B7280]">
                                    {(video.size / (1024 * 1024)).toFixed(2)} MB
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setVideo(null)}
                            className="rounded-lg p-1.5 text-gray-500 hover:bg-red-50 hover:text-[#D93025]"
                            aria-label="Remove video"
                        >
                            <Trash2 className="h-4 w-4" />
                        </button>
                    </div>
                )}
            </div>

            {error && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#D93025]">
                    {error}
                </p>
            )}
        </div>
    );
}
