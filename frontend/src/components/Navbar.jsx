import { Link, useLocation, useNavigate } from 'react-router-dom';
import logo from '../assets/logo.svg';

function Navbar() {
  const navigate = useNavigate();
  useLocation(); // re-render on route change so the auth links stay in sync
  const isLoggedIn = !!localStorage.getItem('access');

  const handleLogout = () => {
    localStorage.removeItem('access');
    localStorage.removeItem('refresh');
    navigate('/login');
  };

  const link = 'text-sm font-medium text-emerald-600 transition-colors hover:text-emerald-400';

  return (
    <header className="sticky top-0 z-30 border-b border-emerald-200 bg-white/80 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center gap-5 px-4 py-3">
        <Link to="/" aria-label="Protekt home" className="flex items-center">
          <img src={logo} alt="Protekt" className="h-9 w-auto" />
        </Link>

        <div className="ml-auto flex items-center gap-5">
          <Link to="/cart" className={link}>Cart</Link>

          {isLoggedIn ? (
            <>
              <Link to="/orders" className={link}>Orders</Link>
              <button
                onClick={handleLogout}
                className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-1.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className={link}>Log in</Link>
              <Link
                to="/register"
                className="rounded-lg bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-1.5 text-sm font-semibold text-emerald-950 transition hover:from-emerald-300 hover:to-teal-300"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
