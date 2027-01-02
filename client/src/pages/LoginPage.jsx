import { Eye, EyeOff, Lock, Mail, Shield } from "lucide-react";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useLoginMutation } from "../features/api/baseApi";
import { setCredentials } from "../features/auth/authSlice";
import { getDashboardPathByRole } from "../utils/constants";
import { getErrorMessage } from "../utils/format";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({});
    const [serverError, setServerError] = useState("");

    const [login, { isLoading }] = useLoginMutation();
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();

    const validate = () => {
        const errs = {};
        if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
            errs.email = "Enter a valid email address";
        }
        if (!password) {
            errs.password = "Password is required";
        }
        setFieldErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setServerError("");
        if (!validate()) return;

        try {
            const data = await login({ email: email.trim(), password }).unwrap();
            dispatch(setCredentials(data));
            const fallbackPath = getDashboardPathByRole(data.user.role);
            const fromPath = location.state?.from?.pathname;
            navigate(fromPath || fallbackPath, { replace: true });
        } catch (err) {
            setServerError(getErrorMessage(err, "Invalid email or password"));
        }
    };

    return (
        <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-10 sm:py-14">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
                <div className="mb-6 text-center">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#1E3A5F] text-white">
                        <Shield className="h-6 w-6" />
                    </div>
                    <h1 className="text-2xl font-bold text-[#1F2937]">Sign in to SafeWatch</h1>
                    <p className="mt-1 text-sm text-[#6B7280]">
                        Access your citizen, authority, or admin workspace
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
                        <label htmlFor="login-email" className="mb-1 block text-sm font-medium text-[#1F2937]">
                            Email address
                        </label>
                        <div className="relative">
                            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <input
                                id="login-email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                autoComplete="email"
                                className="min-h-[44px] w-full rounded-lg border border-gray-300 pl-9 pr-3 text-sm focus:border-[#1E3A5F] focus:outline-none"
                            />
                        </div>
                        {fieldErrors.email && (
                            <p className="mt-1 text-xs text-[#D93025]">{fieldErrors.email}</p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="login-password" className="mb-1 block text-sm font-medium text-[#1F2937]">
                            Password
                        </label>
                        <div className="relative">
                            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <input
                                id="login-password"
                                type={showPassword ? "text" : "password"}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter your password"
                                autoComplete="current-password"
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
                        {fieldErrors.password && (
                            <p className="mt-1 text-xs text-[#D93025]">{fieldErrors.password}</p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="min-h-[44px] w-full rounded-xl bg-[#1E3A5F] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#162C49] disabled:opacity-60"
                    >
                        {isLoading ? "Signing in..." : "Login"}
                    </button>
                </form>

                <p className="mt-5 text-center text-sm text-[#6B7280]">
                    New to SafeWatch?{" "}
                    <Link to="/register" className="font-semibold text-[#1E3A5F] hover:underline">
                        Create citizen account
                    </Link>
                </p>
            </div>

            <p className="mt-4 text-center text-xs text-[#6B7280]">
                Need to report urgently?{" "}
                <Link to="/report" className="font-semibold text-[#D93025] hover:underline">
                    You can report anonymously without an account
                </Link>
            </p>
        </div>
    );
}
