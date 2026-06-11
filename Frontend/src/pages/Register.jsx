import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Register Page — user registration form.
 * Full UI will be designed in the next phase.
 */
const Register = () => {
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
        role: "student",
        department: "",
        year: "",
    });
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const { register } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (formData.password !== formData.confirmPassword) {
            setError("Passwords do not match");
            return;
        }

        if (formData.password.length < 6) {
            setError("Password must be at least 6 characters");
            return;
        }

        setLoading(true);

        try {
            const payload = {
                name: formData.name,
                email: formData.email,
                password: formData.password,
                role: formData.role,
                department: formData.department || undefined,
                year: formData.year ? parseInt(formData.year) : undefined,
            };

            const user = await register(payload);

            const dashboardMap = {
                admin: "/admin/dashboard",
                faculty: "/faculty/dashboard",
                student: "/student/dashboard",
            };

            const from = location.state?.from?.pathname || null;
            navigate(from || dashboardMap[user.role] || "/", { replace: true });
        } catch (err) {
            setError(
                err.response?.data?.message ||
                    "Registration failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-surface-950 px-4 py-12">
            <div className="w-full max-w-md">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-white">
                        Join{" "}
                        <span className="text-primary-500">UniSphere</span>
                    </h1>
                    <p className="text-surface-200 mt-2">
                        Create your account
                    </p>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="bg-surface-900 rounded-2xl p-8 border border-surface-700/50"
                >
                    {error && (
                        <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg mb-6 text-sm">
                            {error}
                        </div>
                    )}

                    <div className="mb-4">
                        <label
                            htmlFor="register-name"
                            className="block text-sm font-medium text-surface-200 mb-2"
                        >
                            Full Name
                        </label>
                        <input
                            id="register-name"
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            required
                            placeholder="John Doe"
                            className="w-full px-4 py-3 bg-surface-800 border border-surface-700 rounded-lg text-white placeholder-surface-200/50 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
                        />
                    </div>

                    <div className="mb-4">
                        <label
                            htmlFor="register-email"
                            className="block text-sm font-medium text-surface-200 mb-2"
                        >
                            Email
                        </label>
                        <input
                            id="register-email"
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            required
                            placeholder="you@university.edu"
                            className="w-full px-4 py-3 bg-surface-800 border border-surface-700 rounded-lg text-white placeholder-surface-200/50 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                        <div>
                            <label
                                htmlFor="register-role"
                                className="block text-sm font-medium text-surface-200 mb-2"
                            >
                                Role
                            </label>
                            <select
                                id="register-role"
                                name="role"
                                value={formData.role}
                                onChange={handleChange}
                                className="w-full px-4 py-3 bg-surface-800 border border-surface-700 rounded-lg text-white focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
                            >
                                <option value="student">Student</option>
                                <option value="faculty">Faculty</option>
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor="register-department"
                                className="block text-sm font-medium text-surface-200 mb-2"
                            >
                                Department
                            </label>
                            <input
                                id="register-department"
                                type="text"
                                name="department"
                                value={formData.department}
                                onChange={handleChange}
                                placeholder="CSE"
                                className="w-full px-4 py-3 bg-surface-800 border border-surface-700 rounded-lg text-white placeholder-surface-200/50 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
                            />
                        </div>
                    </div>

                    {formData.role === "student" && (
                        <div className="mb-4">
                            <label
                                htmlFor="register-year"
                                className="block text-sm font-medium text-surface-200 mb-2"
                            >
                                Year
                            </label>
                            <select
                                id="register-year"
                                name="year"
                                value={formData.year}
                                onChange={handleChange}
                                className="w-full px-4 py-3 bg-surface-800 border border-surface-700 rounded-lg text-white focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
                            >
                                <option value="">Select Year</option>
                                <option value="1">1st Year</option>
                                <option value="2">2nd Year</option>
                                <option value="3">3rd Year</option>
                                <option value="4">4th Year</option>
                            </select>
                        </div>
                    )}

                    <div className="mb-4">
                        <label
                            htmlFor="register-password"
                            className="block text-sm font-medium text-surface-200 mb-2"
                        >
                            Password
                        </label>
                        <input
                            id="register-password"
                            type="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            required
                            placeholder="••••••••"
                            className="w-full px-4 py-3 bg-surface-800 border border-surface-700 rounded-lg text-white placeholder-surface-200/50 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
                        />
                    </div>

                    <div className="mb-6">
                        <label
                            htmlFor="register-confirm-password"
                            className="block text-sm font-medium text-surface-200 mb-2"
                        >
                            Confirm Password
                        </label>
                        <input
                            id="register-confirm-password"
                            type="password"
                            name="confirmPassword"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            required
                            placeholder="••••••••"
                            className="w-full px-4 py-3 bg-surface-800 border border-surface-700 rounded-lg text-white placeholder-surface-200/50 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3 bg-primary-600 hover:bg-primary-700 text-white font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                        {loading ? "Creating account..." : "Create Account"}
                    </button>

                    <p className="text-center text-surface-200 mt-6 text-sm">
                        Already have an account?{" "}
                        <Link
                            to="/login"
                            state={{ from: location.state?.from }}
                            className="text-primary-400 hover:text-primary-300 font-medium"
                        >
                            Sign In
                        </Link>
                    </p>
                </form>
            </div>
        </div>
    );
};

export default Register;
