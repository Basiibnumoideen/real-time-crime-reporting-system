import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import { getDashboardPathByRole } from "../utils/constants";

export default function RoleRoute({ roles = [], children }) {
    const { token, user } = useSelector((state) => state.auth);

    if (!token || !user) {
        return <Navigate to="/login" replace />;
    }
    if (!roles.includes(user.role)) {
        return <Navigate to={getDashboardPathByRole(user.role)} replace />;
    }
    return children;
}
