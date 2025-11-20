import { useNavigate } from "react-router-dom";
import { useCallback, useEffect } from "react";
import { roles } from "@/utils/constants";
import { RootState, useAppSelector } from "@/store/store";
import { UserType } from "@/types/userTypes";

const PublicRoutes = ({ children }) => {
  const navigate = useNavigate();
  const { authUserData } = useAppSelector((state: RootState) => state?.user)

  const handlePublicRoute = useCallback((data: UserType) => {
    if (data?.role) {
      const userRole = data?.role?.toUpperCase();
      const allowedPaths = roles[userRole] || [];
      if (allowedPaths?.length > 0) {
        navigate(allowedPaths[0], { replace: true });
      }
    }
  }, [authUserData])

  useEffect(() => {
    handlePublicRoute(authUserData);
  }, [authUserData]);

  return children;
};

export default PublicRoutes;