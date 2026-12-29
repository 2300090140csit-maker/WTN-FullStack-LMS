import React, { useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LearnHubLogo, BellIcon, SearchIcon, SitemapIcon, HomeIcon } from './Icons';

export default function Layout({ breadcrumbs = [], children }) {
  const { user, unreadCount, sidebarCourses, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [pagesExpanded, setPagesExpanded] = useState(true);
  const [coursesExpanded, setCoursesExpanded] = useState(true);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!searchOpen) {
      setSearchOpen(true);
      return;
    }
    navigate(`/courses?search=${encodeURIComponent(searchTerm.trim())}`);
  };

  const roleHome = user?.role === 'ADMIN' ? '/admin' : user?.role === 'INSTRUCTOR' ? '/instructor' : '/student';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Top White University Header */}
      <header className="lh-header">
        <Link to="/" className="lh-logo-link">
          <LearnHubLogo />
        </Link>

        <div className="lh-header-right">
          {user && (
            <>
              <button
                type="button"
                className="lh-bell-btn"
                title="Notifications"
                onClick={() => navigate('/notifications')}
              >
                <BellIcon />
                {unreadCount > 0 && <span className="lh-bell-badge">{unreadCount}</span>}
              </button>

              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  className="lh-user-trigger"
                  onClick={() => setUserMenuOpen((v) => !v)}
                >
                  <span>{user.fullName} {user.studentId || ''}</span>
                  <span style={{ color: '#555555', fontSize: 10 }}>▼</span>
                  <span className="lh-avatar-circle">{user.avatarInitials || 'LH'}</span>
                </button>
                {userMenuOpen && (
                  <div className="lh-user-menu" onMouseLeave={() => setUserMenuOpen(false)}>
                    <div className="lh-user-menu-header">
                      <strong>{user.role}</strong> &bull; {user.email}
                    </div>
                    <Link to={roleHome} onClick={() => setUserMenuOpen(false)}>Role Dashboard</Link>
                    <Link to="/profile" onClick={() => setUserMenuOpen(false)}>User Profile</Link>
                    <Link to="/notifications" onClick={() => setUserMenuOpen(false)}>Notifications ({unreadCount})</Link>
                    <Link to="/certificates" onClick={() => setUserMenuOpen(false)}>Certificates</Link>
                    <button type="button" onClick={() => { logout(); navigate('/login'); }}>Log out</button>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </header>

      {/* Dark Charcoal Horizontal Navigation Bar */}
      <nav className="lh-navbar">
        <ul className="lh-nav-links">
          <li className="lh-nav-item">
            <NavLink to="/" end className={({ isActive }) => `lh-nav-link${isActive ? ' active' : ''}`}>Home</NavLink>
          </li>
          <li className="lh-nav-item">
            <NavLink to="/dashboard" className={({ isActive }) => `lh-nav-link${isActive ? ' active' : ''}`}>Dashboard</NavLink>
          </li>
          <li className="lh-nav-item">
            <NavLink to="/my-courses" className={({ isActive }) => `lh-nav-link${isActive ? ' active' : ''}`}>My courses</NavLink>
          </li>
          <li className="lh-nav-item">
            <NavLink to="/courses" className={({ isActive }) => `lh-nav-link${isActive ? ' active' : ''}`}>All courses</NavLink>
          </li>
          {user?.role === 'INSTRUCTOR' && (
            <li className="lh-nav-item">
              <NavLink to="/instructor/create-course" className={({ isActive }) => `lh-nav-link${isActive ? ' active' : ''}`}>Create course</NavLink>
            </li>
          )}
          {user?.role === 'ADMIN' && (
            <li className="lh-nav-item">
              <NavLink to="/admin" className={({ isActive }) => `lh-nav-link${isActive ? ' active' : ''}`}>Admin panel</NavLink>
            </li>
          )}
          <li className="lh-nav-item" onMouseLeave={() => setHelpOpen(false)}>
            <button type="button" className="lh-nav-link" onClick={() => setHelpOpen((v) => !v)}>
              Help <span style={{ fontSize: 10 }}>▼</span>
            </button>
            {helpOpen && (
              <div className="lh-nav-dropdown">
                <Link to="/assignments" onClick={() => setHelpOpen(false)}>Assignments Guide</Link>
                <Link to="/quizzes" onClick={() => setHelpOpen(false)}>Quiz Instructions</Link>
                <Link to="/certificates" onClick={() => setHelpOpen(false)}>Certificate Criteria</Link>
                <Link to="/feedback" onClick={() => setHelpOpen(false)}>Submit Feedback</Link>
              </div>
            )}
          </li>
        </ul>

        <form className="lh-nav-search" onSubmit={handleSearch}>
          {searchOpen && (
            <input
              type="text"
              className="lh-nav-search-input"
              placeholder="Search courses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              autoFocus
            />
          )}
          <button type="submit" className="lh-search-btn" title="Search courses">
            <SearchIcon />
          </button>
        </form>
      </nav>

      {/* Main Content Area + Right Navigation Sidebar */}
      <div className="lh-shell" style={{ flex: 1, width: '100%' }}>
        <div className="lh-breadcrumb">
          <Link to="/dashboard">Dashboard</Link>
          {breadcrumbs.map((b, i) => (
            <React.Fragment key={i}>
              <span className="sep">&gt;</span>
              {b.to ? <Link to={b.to}>{b.label}</Link> : <span>{b.label}</span>}
            </React.Fragment>
          ))}
        </div>

        <div className="lh-content-grid">
          <main>{children}</main>

          <aside className="lh-sidebar">
            <div className="lh-sidebar-header">
              <div className="lh-sidebar-icon"><SitemapIcon /></div>
              <div className="lh-sidebar-title">Navigation</div>
            </div>

            <ul className="lh-sidebar-tree">
              <li className="lh-tree-item">
                <Link to={roleHome} className={`lh-tree-link${location.pathname === roleHome ? ' active' : ''}`}>
                  Dashboard ({user?.role || 'HOME'})
                </Link>
              </li>
              <li className="lh-tree-item">
                <Link to="/" className={`lh-tree-link${location.pathname === '/' ? ' active' : ''}`}>
                  <HomeIcon /> Site home
                </Link>
              </li>

              <li className="lh-tree-item">
                <button type="button" className="lh-tree-link" onClick={() => setPagesExpanded((v) => !v)}>
                  <span>{pagesExpanded ? '▾' : '▸'}</span> Site pages
                </button>
                {pagesExpanded && (
                  <ul className="lh-tree-children">
                    <li><Link to="/my-courses" className={`lh-tree-link${location.pathname === '/my-courses' ? ' active' : ''}`}><span className="lh-tree-bullet" /> My courses</Link></li>
                    <li><Link to="/courses" className={`lh-tree-link${location.pathname === '/courses' ? ' active' : ''}`}><span className="lh-tree-bullet" /> All courses</Link></li>
                    <li><Link to="/enrollment" className={`lh-tree-link${location.pathname === '/enrollment' ? ' active' : ''}`}><span className="lh-tree-bullet" /> Enrollments</Link></li>
                    <li><Link to="/assignments" className={`lh-tree-link${location.pathname.startsWith('/assignments') ? ' active' : ''}`}><span className="lh-tree-bullet" /> Assignments</Link></li>
                    <li><Link to="/quizzes" className={`lh-tree-link${location.pathname.startsWith('/quizzes') ? ' active' : ''}`}><span className="lh-tree-bullet" /> Online quizzes</Link></li>
                    <li><Link to="/quiz-results" className={`lh-tree-link${location.pathname === '/quiz-results' ? ' active' : ''}`}><span className="lh-tree-bullet" /> Quiz results</Link></li>
                    <li><Link to="/progress" className={`lh-tree-link${location.pathname === '/progress' ? ' active' : ''}`}><span className="lh-tree-bullet" /> Progress tracking</Link></li>
                    <li><Link to="/certificates" className={`lh-tree-link${location.pathname === '/certificates' ? ' active' : ''}`}><span className="lh-tree-bullet" /> Certificates</Link></li>
                    <li><Link to="/feedback" className={`lh-tree-link${location.pathname === '/feedback' ? ' active' : ''}`}><span className="lh-tree-bullet" /> Feedback &amp; ratings</Link></li>
                    <li><Link to="/notifications" className={`lh-tree-link${location.pathname === '/notifications' ? ' active' : ''}`}><span className="lh-tree-bullet" /> Site announcements</Link></li>
                    <li><Link to="/profile" className={`lh-tree-link${location.pathname === '/profile' ? ' active' : ''}`}><span className="lh-tree-bullet" /> User profile</Link></li>
                    {(user?.role === 'INSTRUCTOR' || user?.role === 'ADMIN') && (
                      <>
                        <li><Link to="/instructor/create-course" className="lh-tree-link"><span className="lh-tree-bullet" /> Create course</Link></li>
                        <li><Link to="/instructor/manage-courses" className="lh-tree-link"><span className="lh-tree-bullet" /> Manage courses</Link></li>
                      </>
                    )}
                    {user?.role === 'ADMIN' && (
                      <li><Link to="/admin" className="lh-tree-link"><span className="lh-tree-bullet" /> Admin management</Link></li>
                    )}
                  </ul>
                )}
              </li>

              <li className="lh-tree-item">
                <button type="button" className="lh-tree-link" onClick={() => setCoursesExpanded((v) => !v)}>
                  <span>{coursesExpanded ? '▾' : '▸'}</span> My courses
                </button>
                {coursesExpanded && (
                  <ul className="lh-tree-children">
                    {sidebarCourses.length === 0 && (
                      <li style={{ fontSize: 11.5, color: '#777777', padding: '4px 0' }}>No courses enrolled yet</li>
                    )}
                    {sidebarCourses.map((c) => (
                      <li key={c.id} style={{ marginBottom: 4 }}>
                        <Link to={`/courses/${c.id}`} className="lh-tree-link" style={{ fontSize: 11.5, alignItems: 'flex-start' }}>
                          <span className="lh-tree-pink-dot" style={{ marginTop: 4 }} />
                          <span>{c.courseCode} {c.title}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            </ul>
          </aside>
        </div>
      </div>

      <footer className="lh-footer">
        LearnHub — University Learning Management System &nbsp;|&nbsp; Spring Boot Microservices &amp; React JS &nbsp;|&nbsp; MySQL &bull; Eureka &bull; Kafka &bull; JWT
      </footer>
    </div>
  );
}
