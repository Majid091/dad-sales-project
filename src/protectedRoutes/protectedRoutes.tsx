import React, { useCallback, useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { roles } from "@/utils/constants";
import { RootState, useAppSelector } from "@/store/store";
import { UserType } from "@/types/userTypes";

const ProtectedRoutes = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { authUserData } = useAppSelector((state: RootState) => state?.user)

  const handleRoute = useCallback((data: UserType) => {
    if (data?.role) {
      const userRole = data.role.toUpperCase();
      const allowedPaths = roles[userRole] || [];
      if (allowedPaths.includes(location.pathname) && allowedPaths.length > 0) {
        return navigate(location.pathname, { replace: true });
      }
    }
  }, [authUserData]);

  useEffect(() => {
    handleRoute(authUserData);
  }, [authUserData]);

  return <Outlet />;
};

export default ProtectedRoutes;