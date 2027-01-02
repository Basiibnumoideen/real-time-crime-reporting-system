import { Search, UserPlus } from "lucide-react";
import { useState } from "react";
import { useSelector } from "react-redux";
import EmptyState from "../components/EmptyState";
import Loader from "../components/Loader";
import Modal from "../components/Modal";
import {
    useCreateStaffUserMutation,
    useGetAdminUsersQuery,
    useToggleUserActiveMutation,
} from "../features/api/baseApi";
import { formatDateTime, getErrorMessage } from "../utils/format";

export default function AdminUsersPage() {
    const currentUser = useSelector((state) => state.auth.user);
    const [q, setQ] = useState("");
    const [roleFilter, setRoleFilter] = useState("");
    const [modalOpen, setModalOpen] = useState(false);

    const [form, setForm] = useState({
        name: "",
        email: "",
        phone: "",
        password: "",
        role: "authority",
    });
    const [formError, setFormError] = useState("");

    const { data: users = [], isLoading } = useGetAdminUsersQuery({ q, role: roleFilter });
    const [createStaffUser, { isLoading: creating }] = useCreateStaffUserMutation();
    const [toggleActive] = useToggleUserActiveMutation();

    const handleCreate = async (e) => {
        e.preventDefault();
        setFormError("");
        try {
            await createStaffUser(form).unwrap();
            setModalOpen(false);
            setForm({ name: "", email: "", phone: "", password: "", role: "authority" });
        } catch (err) {
            setFormError(getErrorMessage(err));
        }
    };

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold text-[#1F2937]">User Management</h1>
                    <p className="text-sm text-[#6B7280]">
                        Create authority accounts and activate or deactivate users.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => {
                        setFormError("");
                        setModalOpen(true);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#1E3A5F] px-4 py-2 text-sm font-semibold text-white hover:bg-[#162C49]"
                >
                    <UserPlus className="h-4 w-4" />
                    Add Authority / Staff
                </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:grid-cols-2">
                <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                        type="text"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Search by name or email..."
                        className="min-h-[40px] w-full rounded-lg border border-gray-300 pl-9 pr-3 text-sm"
                    />
                </div>
                <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="min-h-[40px] rounded-lg border border-gray-300 bg-white px-3 text-sm"
                >
                    <option value="">All Roles</option>
                    <option value="citizen">Citizen</option>
                    <option value="authority">Authority</option>
                    <option value="admin">Admin</option>
                </select>
            </div>

            {isLoading ? (
                <Loader label="Loading users..." />
            ) : users.length === 0 ? (
                <EmptyState title="No users found" description="Try another search query." />
            ) : (
                <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase text-[#6B7280]">
                                <tr>
                                    <th className="px-4 py-3">Name</th>
                                    <th className="px-4 py-3">Email</th>
                                    <th className="px-4 py-3">Role</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Joined</th>
                                    <th className="px-4 py-3 text-right">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {users.map((u) => {
                                    const isSelf = u._id === currentUser?.id || u._id === currentUser?._id;
                                    return (
                                        <tr key={u._id} className="hover:bg-gray-50">
                                            <td className="px-4 py-3 font-medium text-[#1F2937]">{u.name}</td>
                                            <td className="px-4 py-3 text-[#6B7280]">{u.email}</td>
                                            <td className="px-4 py-3 capitalize">
                                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                                                    {u.role}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span
                                                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                        u.isActive
                                                            ? "bg-emerald-50 text-[#15803D]"
                                                            : "bg-red-50 text-[#D93025]"
                                                    }`}
                                                >
                                                    {u.isActive ? "Active" : "Deactivated"}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-[#6B7280]">
                                                {formatDateTime(u.createdAt)}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <button
                                                    type="button"
                                                    disabled={isSelf}
                                                    onClick={() => toggleActive(u._id)}
                                                    className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-[#1F2937] hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                                                >
                                                    {u.isActive ? "Deactivate" : "Activate"}
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            <Modal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                title="Create Authority / Staff Account"
            >
                <form onSubmit={handleCreate} className="space-y-3.5">
                    {formError && (
                        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-[#D93025]">
                            {formError}
                        </p>
                    )}
                    <div>
                        <label className="mb-1 block text-xs font-medium text-[#1F2937]">Name</label>
                        <input
                            type="text"
                            required
                            value={form.name}
                            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                            placeholder="SI Arjun Menon"
                            className="min-h-[40px] w-full rounded-lg border border-gray-300 px-3 text-sm"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-medium text-[#1F2937]">Email</label>
                        <input
                            type="email"
                            required
                            value={form.email}
                            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                            placeholder="officer2@safewatch.test"
                            className="min-h-[40px] w-full rounded-lg border border-gray-300 px-3 text-sm"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-medium text-[#1F2937]">Role</label>
                        <select
                            value={form.role}
                            onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                            className="min-h-[40px] w-full rounded-lg border border-gray-300 bg-white px-3 text-sm"
                        >
                            <option value="authority">Authority</option>
                            <option value="admin">Admin</option>
                            <option value="citizen">Citizen</option>
                        </select>
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-medium text-[#1F2937]">
                            Password (min 8 chars)
                        </label>
                        <input
                            type="password"
                            required
                            minLength={8}
                            value={form.password}
                            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                            className="min-h-[40px] w-full rounded-lg border border-gray-300 px-3 text-sm"
                        />
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={() => setModalOpen(false)}
                            className="min-h-[40px] rounded-lg border border-gray-300 px-4 text-sm font-medium"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={creating}
                            className="min-h-[40px] rounded-lg bg-[#1E3A5F] px-4 text-sm font-semibold text-white hover:bg-[#162C49]"
                        >
                            {creating ? "Creating..." : "Create Account"}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
