import { Navigate, Outlet } from 'react-router-dom';

function PrivateRoute({children}) {
  const token = localStorage.getItem('access');

  return token ? children : <Navigate to="/login" />;
}

export default PrivateRoute;