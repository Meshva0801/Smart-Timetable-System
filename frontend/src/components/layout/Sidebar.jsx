import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  HiOutlineViewGrid,
  HiOutlineOfficeBuilding,
  HiOutlineAcademicCap,
  HiOutlineCalendar,
  HiOutlineBookOpen,
  HiOutlineUsers,
  HiOutlineCube,
  HiOutlineBeaker,
  HiOutlineClipboardList,
  HiOutlineDocumentReport,
  HiOutlineCog,
  HiOutlineLogout,
  HiOutlineUserGroup,
  HiOutlineChevronLeft,
  HiOutlineBell,
  HiOutlineCheckCircle
} from 'react-icons/hi';
import { useState } from 'react';

const Sidebar = ({ collapsed, setCollapsed }) => {
  const { user, logout, isAdmin, isFaculty } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const adminLinks = [
    { to: '/admin/dashboard', icon: HiOutlineViewGrid, label: 'Dashboard' },
    { to: '/admin/departments', icon: HiOutlineOfficeBuilding, label: 'Departments' },
    { to: '/admin/courses', icon: HiOutlineAcademicCap, label: 'Courses' },
    { to: '/admin/semesters', icon: HiOutlineCalendar, label: 'Semesters' },
    { to: '/admin/subjects', icon: HiOutlineBookOpen, label: 'Subjects' },
    { to: '/admin/faculty', icon: HiOutlineUsers, label: 'Faculty' },
    { to: '/admin/classrooms', icon: HiOutlineCube, label: 'Classrooms' },
    { to: '/admin/laboratories', icon: HiOutlineBeaker, label: 'Laboratories' },
    { to: '/admin/timetable', icon: HiOutlineClipboardList, label: 'Timetable' },
    { to: '/admin/attendance', icon: HiOutlineCheckCircle, label: 'Attendance' },
    { to: '/admin/reports', icon: HiOutlineDocumentReport, label: 'Reports' },
    { to: '/admin/users', icon: HiOutlineUserGroup, label: 'Users' },
    { to: '/admin/settings', icon: HiOutlineCog, label: 'Settings' },
  ];

  const facultyLinks = [
    { to: '/faculty/dashboard', icon: HiOutlineBell, label: 'Notifications' },
    { to: '/faculty/timetable', icon: HiOutlineClipboardList, label: 'My Timetable' },
    { to: '/faculty/subjects', icon: HiOutlineBookOpen, label: 'My Subjects' },
    { to: '/faculty/attendance', icon: HiOutlineCheckCircle, label: 'Attendance' },
    { to: '/faculty/settings', icon: HiOutlineCog, label: 'Profile' },
  ];

  const studentLinks = [
    { to: '/student/dashboard', icon: HiOutlineViewGrid, label: 'Dashboard' },
    { to: '/student/timetable', icon: HiOutlineClipboardList, label: 'Timetable' },
    { to: '/student/attendance', icon: HiOutlineCheckCircle, label: 'My Attendance' },
    { to: '/student/settings', icon: HiOutlineCog, label: 'Profile' },
  ];

  const links = isAdmin ? adminLinks : isFaculty ? facultyLinks : studentLinks;

  return (
    <aside
      className={`fixed left-0 top-0 h-screen z-40 transition-all duration-300 flex flex-col`}
      style={{
        width: collapsed ? '80px' : '256px',
        background: 'linear-gradient(180deg, rgba(15,23,42,0.98) 0%, rgba(2,6,23,0.98) 100%)',
        borderRight: '1px solid rgba(148,163,184,0.08)'
      }}
    >
      {/* Logo */}
      <div className="flex items-center justify-between h-16 border-b border-white/5" style={{ padding: '10px' }}>
        {!collapsed && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <span className="text-white font-bold text-sm">ST</span>
            </div>
            <div>
              <h1 className="text-sm font-bold text-white">SmartTime</h1>
              <p className="text-[10px] text-dark-500">Timetable System</p>
            </div>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-lg hover:bg-white/5 text-dark-400 hover:text-dark-200 transition-colors"
        >
          <HiOutlineChevronLeft className={`w-4 h-4 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `sidebar-link ${isActive ? 'active' : ''} ${collapsed ? 'justify-center px-3' : ''}`
            }
            title={collapsed ? link.label : undefined}
          >
            <link.icon className="w-5 h-5 flex-shrink-0" />
            {!collapsed && <span>{link.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User / Logout */}
      <div className="px-3 py-4 border-t border-white/5">
        {!collapsed && user && (
          <div className="flex items-center gap-3 px-3 mb-3">
            <div className="w-8 h-8 rounded-full bg-primary-600/20 flex items-center justify-center">
              <span className="text-primary-400 font-semibold text-xs">
                {user.name?.charAt(0)?.toUpperCase()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-dark-200 truncate">{user.name}</p>
              <p className="text-[10px] text-dark-500 capitalize">{user.role}</p>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className={`sidebar-link w-full text-red-400 hover:bg-red-500/10 hover:text-red-300 ${collapsed ? 'justify-center px-3' : ''}`}
        >
          <HiOutlineLogout className="w-5 h-5" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
