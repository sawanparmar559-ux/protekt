import { Link, useLocation, useNavigate } from 'react-router-dom';
import logo from '../assets/logo.svg';

function Navbar() {
  const navigate = useNavigate();
  useLocation(); 
  const isLoggedIn = !!localStorage.getItem('access');

  const handleLogout = () => {
    localStorage.removeItem('access');
    localStorage.removeItem('refresh');
    navigate('/login');
  };

  const link = 'text-sm font-medium text-ink-dark transition-colors hover:text-ink-dark/70';

  return (
    <header className="sticky top-0 z-30 border-b border-ink-dark/15 bg-mint shadow-md shadow-ink-dark/20">
      <nav className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:gap-5">
        <Link to="/" aria-label="Protekt home" className="flex items-center">
          <img src={logo} alt="Protekt" className="h-9 w-auto" />
        </Link>

        <div className="ml-auto flex items-center gap-4 sm:gap-5">
          <Link to="/cart" className={link}>Cart</Link>

          {isLoggedIn ? (
            <>
              <Link to="/orders" className={link}>Orders</Link>
              <button
                onClick={handleLogout}
                className="rounded-lg border border-ink-dark/20 bg-control px-3 py-1.5 text-sm font-semibold text-ink-dark transition hover:bg-control/80 sm:px-4"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className={link}>Log in</Link>
              <Link
                to="/register"
                className="rounded-lg bg-control px-3 py-1.5 text-sm font-semibold text-ink-dark transition hover:bg-control/80 sm:px-4"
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
