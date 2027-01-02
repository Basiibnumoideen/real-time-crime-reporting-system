import { Eye, EyeOff, Lock, Mail, Phone, Shield, User } from "lucide-react";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { useRegisterMutation } from "../features/api/baseApi";
import { setCredentials } from "../features/auth/authSlice";
import { getErrorMessage } from "../utils/format";

export default function RegisterPage() {
    const [form, setForm] = useState({
        name: "",
        email: "",
        phone: "",
        password: "",
        confirmPassword: "",
    });
    const [showPassword, setShowPassword] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const [serverError, setServerError] = useState("");

    const [register, { isLoading }] = useRegisterMutation();
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const update = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

    const passwordStrength =
        form.password.length >= 12 && /\d/.test(form.password)
            ? "Strong"
            : form.password.length >= 8
            ? "Good (8+ characters)"
            : form.password.length > 0
            ? "Too short (minimum 8 characters)"
            : "";

    const validate = () => {
        const errs = {};
        if (!form.name.trim()) errs.name = "Full name is required";
        if (!form.email.trim() || !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
            errs.email = "Enter a valid email address";
        }
        if (form.password.length < 8) {
            errs.password = "Password must be at least 8 characters";
        }
        if (form.password !== form.confirmPassword) {
            errs.confirmPassword = "Passwords do not match";
        }
        setFieldErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setServerError("");
        if (!validate()) return;

        try {
            const payload = {
                name: form.name.trim(),
                email: form.email.trim(),
                password: form.password,
                ...(form.phone.trim() ? { phone: form.phone.trim() } : {}),
            };
            const data = await register(payload).unwrap();
            dispatch(setCredentials(data));
            navigate("/citizen", { replace: true });
        } catch (err) {
            setServerError(getErrorMessage(err, "Registration failed"));
        }
    };

    return (
        <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-10">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
                <div className="mb-6 text-center">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#1E3A5F] text-white">
                        <Shield className="h-6 w-6" />
                    </div>
                    <h1 className="text-2xl font-bold text-[#1F2937]">Create Citizen Account</h1>
                    <p className="mt-1 text-sm text-[#6B7280]">
                        Track your named reports and receive real-time status updates
                    </p>
                </div>

                {serverError && (
                    <div
                        role="alert"
                        className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-[#D93025]"
                    >
                        {serverError}
                    </div>
                )}

                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                    <div>
                        <label htmlFor="reg-name" className="mb-1 block text-sm font-medium text-[#1F2937]">
                            Full name
                        </label>
                        <div className="relative">
                            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <input
                                id="reg-name"
                                type="text"
                                value={form.name}
                                onChange={(e) => update("name", e.target.value)}
                                placeholder="Anjali Nair"
                                className="min-h-[44px] w-full rounded-lg border border-gray-300 pl-9 pr-3 text-sm focus:border-[#1E3A5F] focus:outline-none"
                            />
                        </div>
                        {fieldErrors.name && <p className="mt-1 text-xs text-[#D93025]">{fieldErrors.name}</p>}
                    </div>

                    <div>
                        <label htmlFor="reg-email" className="mb-1 block text-sm font-medium text-[#1F2937]">
                            Email address
                        </label>
                        <div className="relative">
                            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <input
                                id="reg-email"
                                type="email"
                                value={form.email}
                                onChange={(e) => update("email", e.target.value)}
                                placeholder="anjali@example.com"
                                className="min-h-[44px] w-full rounded-lg border border-gray-300 pl-9 pr-3 text-sm focus:border-[#1E3A5F] focus:outline-none"
                            />
                        </div>
                        {fieldErrors.email && <p className="mt-1 text-xs text-[#D93025]">{fieldErrors.email}</p>}
                    </div>

                    <div>
                        <label htmlFor="reg-phone" className="mb-1 block text-sm font-medium text-[#1F2937]">
                            Phone number <span className="text-xs font-normal text-[#6B7280]">(optional)</span>
                        </label>
                        <div className="relative">
                            <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <input
                                id="reg-phone"
                                type="tel"
                                value={form.phone}
                                onChange={(e) => update("phone", e.target.value)}
                                placeholder="9876543210"
                                className="min-h-[44px] w-full rounded-lg border border-gray-300 pl-9 pr-3 text-sm focus:border-[#1E3A5F] focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="reg-password" className="mb-1 block text-sm font-medium text-[#1F2937]">
                            Password
                        </label>
                        <div className="relative">
                            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <input
                                id="reg-password"
                                type={showPassword ? "text" : "password"}
                                value={form.password}
                                onChange={(e) => update("password", e.target.value)}
                                placeholder="At least 8 characters"
                                className="min-h-[44px] w-full rounded-lg border border-gray-300 pl-9 pr-10 text-sm focus:border-[#1E3A5F] focus:outline-none"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword((v) => !v)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:text-gray-600"
                            >
                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                        </div>
                        {passwordStrength && (
                            <p className={`mt-1 text-xs ${form.password.length >= 8 ? "text-[#15803D]" : "text-amber-700"}`}>
                                Strength: {passwordStrength}
                            </p>
                        )}
                        {fieldErrors.password && <p className="mt-1 text-xs text-[#D93025]">{fieldErrors.password}</p>}
                    </div>

                    <div>
                        <label htmlFor="reg-confirm" className="mb-1 block text-sm font-medium text-[#1F2937]">
                            Confirm password
                        </label>
                        <input
                            id="reg-confirm"
                            type="password"
                            value={form.confirmPassword}
                            onChange={(e) => update("confirmPassword", e.target.value)}
                            placeholder="Re-enter password"
                            className="min-h-[44px] w-full rounded-lg border border-gray-300 px-3 text-sm focus:border-[#1E3A5F] focus:outline-none"
                        />
                        {fieldErrors.confirmPassword && (
                            <p className="mt-1 text-xs text-[#D93025]">{fieldErrors.confirmPassword}</p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="min-h-[44px] w-full rounded-xl bg-[#1E3A5F] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#162C49] disabled:opacity-60"
                    >
                        {isLoading ? "Creating account..." : "Register"}
                    </button>
                </form>

                <p className="mt-5 text-center text-sm text-[#6B7280]">
                    Already registered?{" "}
                    <Link to="/login" className="font-semibold text-[#1E3A5F] hover:underline">
                        Sign in
                    </Link>
                </p>
            </div>
        </div>
    );
}
