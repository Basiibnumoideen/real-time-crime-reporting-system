import { Plus } from "lucide-react";
import { useState } from "react";
import Loader from "../components/Loader";
import {
    useCreateCategoryMutation,
    useGetCategoriesQuery,
    useUpdateCategoryMutation,
} from "../features/api/baseApi";
import { getErrorMessage } from "../utils/format";

export default function AdminCategoriesPage() {
    const { data: categories = [], isLoading } = useGetCategoriesQuery({ includeInactive: "true" });
    const [createCategory, { isLoading: creating }] = useCreateCategoryMutation();
    const [updateCategory] = useUpdateCategoryMutation();

    const [name, setName] = useState("");
    const [color, setColor] = useState("#1E3A5F");
    const [error, setError] = useState("");

    const handleCreate = async (e) => {
        e.preventDefault();
        setError("");
        if (!name.trim()) {
            setError("Category name is required");
            return;
        }
        try {
            await createCategory({ name: name.trim(), color }).unwrap();
            setName("");
        } catch (err) {
            setError(getErrorMessage(err));
        }
    };

    return (
        <div className="mx-auto max-w-3xl space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-[#1F2937]">Incident Categories</h1>
                <p className="text-sm text-[#6B7280]">
                    Add new incident categories or deactivate unused ones without breaking existing reports.
                </p>
            </div>

            <form
                onSubmit={handleCreate}
                className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:flex-row sm:items-end"
            >
                <div className="flex-1">
                    <label htmlFor="cat-name" className="mb-1 block text-xs font-medium text-[#1F2937]">
                        New category name
                    </label>
                    <input
                        id="cat-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g., Cyber Crime"
                        className="min-h-[42px] w-full rounded-lg border border-gray-300 px-3 text-sm"
                    />
                </div>
                <div>
                    <label htmlFor="cat-color" className="mb-1 block text-xs font-medium text-[#1F2937]">
                        Marker colour
                    </label>
                    <input
                        id="cat-color"
                        type="color"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        className="h-[42px] w-16 cursor-pointer rounded-lg border border-gray-300 bg-white p-1"
                    />
                </div>
                <button
                    type="submit"
                    disabled={creating}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-[#1E3A5F] px-4 text-sm font-semibold text-white hover:bg-[#162C49]"
                >
                    <Plus className="h-4 w-4" />
                    {creating ? "Adding..." : "Add Category"}
                </button>
            </form>

            {error && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#D93025]">
                    {error}
                </p>
            )}

            {isLoading ? (
                <Loader label="Loading categories..." />
            ) : (
                <div className="divide-y divide-gray-200 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs">
                    {categories.map((cat) => (
                        <div
                            key={cat._id}
                            className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                        >
                            <div className="flex items-center gap-3">
                                <span
                                    className="h-4 w-4 rounded-full border border-gray-200"
                                    style={{ backgroundColor: cat.color || "#475569" }}
                                />
                                <div>
                                    <p className="text-sm font-semibold text-[#1F2937]">{cat.name}</p>
                                    <p className="text-xs text-[#6B7280]">
                                        {cat.isActive ? "Active in report form" : "Inactive"}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() =>
                                    updateCategory({ id: cat._id, isActive: !cat.isActive })
                                }
                                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                                    cat.isActive
                                        ? "border-gray-300 text-[#1F2937] hover:bg-gray-50"
                                        : "border-emerald-200 bg-emerald-50 text-[#15803D]"
                                }`}
                            >
                                {cat.isActive ? "Deactivate" : "Reactivate"}
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
