import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useEventSearch } from '../../context/SearchContext';

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { searchQuery, setSearchQuery, triggerScrollToResults } =
    useEventSearch();
  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const avatarButtonRef = useRef(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        avatarButtonRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (location.pathname !== '/events') {
      navigate('/events');
    }
    triggerScrollToResults();
  };

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login');
  };

  const searchInput = (id) => (
    <form onSubmit={handleSearchSubmit} className="w-full" role="search">
      <label htmlFor={id} className="sr-only">
        Search events by name
      </label>
      <div className="relative">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-white/70 pointer-events-none"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          id={id}
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search events by name..."
          className="w-full pl-10 pr-4 py-2 rounded-full text-sm bg-white/15 text-white placeholder-white/70 border border-white/20 focus:bg-white focus:text-indigo-brand focus:placeholder-indigo-brand/50 transition-colors"
        />
      </div>
    </form>
  );

  return (
    <header className="bg-indigo-brand text-white sticky top-0 z-40">
      <div className="w-full px-4 lg:px-8 py-3 flex items-center justify-between gap-4">
        {/* Left: Logo + Home */}
        <div className="flex items-center gap-5 shrink-0">
          <Link
            to={isAuthenticated ? '/events' : '/login'}
            className="flex items-center gap-2 font-display font-bold text-lg tracking-tight text-white"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="w-5 h-5 text-rose-brand"
            >
              <path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1a2 2 0 0 0 0 4v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1a2 2 0 0 0 0-4V9Z" />
              <path d="M13 7v10" strokeDasharray="2 2" />
            </svg>
            <span>TicketFlow</span>
          </Link>

          {isAuthenticated && (
            <Link
              to="/events"
              className="text-sm font-medium text-white/90 hover:text-white"
            >
              Home
            </Link>
          )}
        </div>

        {/* Centre: Desktop Search */}
        {isAuthenticated && (
          <div className="hidden md:block flex-1 max-w-xl mx-auto">
            {searchInput('header-search-desktop')}
          </div>
        )}

        {/* Right: Avatar Dropdown or Auth Links */}
        <div className="flex items-center gap-3 shrink-0">
          {isAuthenticated ? (
            <div className="relative" ref={menuRef}>
              <button
                ref={avatarButtonRef}
                type="button"
                aria-label="Account menu"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((prev) => !prev)}
                className="w-9 h-9 rounded-full bg-white text-indigo-brand font-bold text-xs flex items-center justify-center ring-2 ring-rose-brand hover:bg-base transition-colors"
              >
                {getInitials(user?.name)}
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Account options"
                  className="absolute right-0 mt-2 w-56 bg-surface text-indigo-brand rounded-xl border border-indigo-brand/15 shadow-xl py-2 z-50"
                >
                  <div className="px-4 py-2 border-b border-indigo-brand/10">
                    <p className="text-sm font-semibold truncate">
                      {user?.name}
                    </p>
                    <p className="text-xs text-indigo-brand/60 capitalize">
                      {user?.role}
                    </p>
                  </div>

                  <Link
                    role="menuitem"
                    to="/bookings/me"
                    onClick={() => setMenuOpen(false)}
                    className="block px-4 py-2 text-sm text-indigo-brand hover:bg-base"
                  >
                    My Bookings
                  </Link>

                  {isAdmin && (
                    <Link
                      role="menuitem"
                      to="/admin/events"
                      onClick={() => setMenuOpen(false)}
                      className="block px-4 py-2 text-sm text-indigo-brand hover:bg-base"
                    >
                      Manage Events
                    </Link>
                  )}

                  <div className="border-t border-indigo-brand/10 mt-1 pt-1">
                    <button
                      role="menuitem"
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm font-medium text-rose-brand hover:bg-rose-brand/5"
                    >
                      Log out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <nav className="flex items-center gap-4">
              <Link
                to="/login"
                className="text-sm font-medium text-white/90 hover:text-white"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-1.5 text-sm font-medium bg-rose-brand text-white rounded-full hover:bg-rose-brand/90"
              >
                Register
              </Link>
            </nav>
          )}
        </div>
      </div>

      {/* Mobile Search Row */}
      {isAuthenticated && (
        <div className="md:hidden px-4 pb-3">
          {searchInput('header-search-mobile')}
        </div>
      )}
    </header>
  );
}
