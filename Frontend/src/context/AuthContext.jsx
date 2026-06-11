import { createContext, useContext, useState, useEffect } from "react";
import { loginUser, registerUser, getMe } from "../api";

const AuthContext = createContext(null);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem("unisphere_token"));
    const [loading, setLoading] = useState(true);

    // Load user on mount if token exists
    useEffect(() => {
        const loadUser = async () => {
            if (token) {
                try {
                    const res = await getMe();
                    setUser(res.data.user);
                } catch {
                    // Token expired or invalid
                    logout();
                }
            }
            setLoading(false);
        };
        loadUser();
    }, []);

    const login = async (email, password) => {
        const res = await loginUser({ email, password });
        const { token: newToken, user: userData } = res.data;

        localStorage.setItem("unisphere_token", newToken);
        localStorage.setItem("unisphere_user", JSON.stringify(userData));
        setToken(newToken);
        setUser(userData);

        return userData;
    };

    const register = async (formData) => {
        const res = await registerUser(formData);
        const { token: newToken, user: userData } = res.data;

        localStorage.setItem("unisphere_token", newToken);
        localStorage.setItem("unisphere_user", JSON.stringify(userData));
        setToken(newToken);
        setUser(userData);

        return userData;
    };

    const logout = () => {
        localStorage.removeItem("unisphere_token");
        localStorage.removeItem("unisphere_user");
        setToken(null);
        setUser(null);
    };

    const isAuthenticated = !!user && !!token;

    const value = {
        user,
        token,
        loading,
        isAuthenticated,
        login,
        register,
        logout,
        setUser,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthContext;
