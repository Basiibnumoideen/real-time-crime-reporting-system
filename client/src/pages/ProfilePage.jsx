import { CheckCircle2, Phone, User } from "lucide-react";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useUpdateProfileMutation } from "../features/api/baseApi";
import { updateUser } from "../features/auth/authSlice";
import { getErrorMessage } from "../utils/format";

export default function ProfilePage() {
    const user = useSelector((state) => state.auth.user);
    const dispatch = useDispatch();
    const [updateProfile, { isLoading }] = useUpdateProfileMutation();

    const [name, setName] = useState(user?.name || "");
    const [phone, setPhone] = useState(user?.phone || "");
    const [saved, setSaved] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSaved(false);
        if (!name.trim()) {
            setError("Name cannot be empty");
            return;
        }
        try {
            const updated = await updateProfile({ name: name.trim(), phone: phone.trim() }).unwrap();
            dispatch(updateUser(updated));
            setSaved(true);
        } catch (err) {
            setError(getErrorMessage(err));
        }
    };

    return (
        <div className="mx-auto max-w-lg">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
                <h1 className="text-xl font-bold text-[#1F2937]">Account Profile</h1>
                <p className="mt-1 text-xs text-[#6B7280]">
                    Manage your personal display name and contact phone.
                </p>

                {saved && (
                    <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-[#15803D]">
                        <CheckCircle2 className="h-4 w-4" />
                        Profile updated successfully.
                    </div>
                )}

                {error && (
                    <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-[#D93025]">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    <div>
                        <label className="mb-1 block text-xs font-medium text-[#6B7280]">Email</label>
                        <input
                            type="email"
                            disabled
                            value={user?.email || ""}
                            className="min-h-[44px] w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm text-gray-500"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-xs font-medium text-[#6B7280]">Role</label>
                        <input
                            type="text"
                            disabled
                            value={user?.role || ""}
                            className="min-h-[44px] w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm capitalize text-gray-500"
                        />
                    </div>

                    <div>
                        <label htmlFor="prof-name" className="mb-1 block text-sm font-medium text-[#1F2937]">
                            Name
                        </label>
                        <div className="relative">
                            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <input
                                id="prof-name"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="min-h-[44px] w-full rounded-lg border border-gray-300 pl-9 pr-3 text-sm focus:border-[#1E3A5F] focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="prof-phone" className="mb-1 block text-sm font-medium text-[#1F2937]">
                            Phone
                        </label>
                        <div className="relative">
                            <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <input
                                id="prof-phone"
                                type="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                className="min-h-[44px] w-full rounded-lg border border-gray-300 pl-9 pr-3 text-sm focus:border-[#1E3A5F] focus:outline-none"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="min-h-[44px] w-full rounded-xl bg-[#1E3A5F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#162C49] disabled:opacity-60"
                    >
                        {isLoading ? "Saving..." : "Save Changes"}
                    </button>
                </form>
            </div>
        </div>
    );
}
