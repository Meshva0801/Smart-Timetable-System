import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getDashboardStats } from '../../services/api';
import {
  HiOutlineUsers,
  HiOutlineBookOpen,
  HiOutlineOfficeBuilding,
  HiOutlineClipboardList,
  HiOutlineCube,
  HiOutlineBeaker,
  HiOutlineAcademicCap,
  HiOutlineUserGroup,
  HiOutlineArrowRight
} from 'react-icons/hi';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await getDashboardStats();
      setStats(res.data.data);
    } catch (error) {
      console.error('Failed to fetch dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const basePath = `/${user?.role || 'admin'}`;

  const statCards = [
    { label: 'Departments', value: stats?.totalDepartments || 0, icon: HiOutlineOfficeBuilding, color: 'from-indigo-500 to-purple-500', glow: 'rgba(99,102,241,0.3)', link: `${basePath}/departments` },
    { label: 'Courses', value: stats?.totalCourses || 0, icon: HiOutlineAcademicCap, color: 'from-blue-500 to-cyan-500', glow: 'rgba(59,130,246,0.3)', link: `${basePath}/courses` },
    { label: 'Subjects', value: stats?.totalSubjects || 0, icon: HiOutlineBookOpen, color: 'from-emerald-500 to-teal-500', glow: 'rgba(16,185,129,0.3)', link: `${basePath}/subjects` },
    { label: 'Faculty', value: stats?.totalFaculties || 0, icon: HiOutlineUsers, color: 'from-amber-500 to-orange-500', glow: 'rgba(245,158,11,0.3)', link: `${basePath}/faculty` },
    { label: 'Classrooms', value: stats?.totalClassrooms || 0, icon: HiOutlineCube, color: 'from-pink-500 to-rose-500', glow: 'rgba(236,72,153,0.3)', link: `${basePath}/classrooms` },
    { label: 'Laboratories', value: stats?.totalLaboratories || 0, icon: HiOutlineBeaker, color: 'from-violet-500 to-purple-500', glow: 'rgba(139,92,246,0.3)', link: `${basePath}/laboratories` },
    { label: 'Timetables', value: stats?.totalTimetables || 0, icon: HiOutlineClipboardList, color: 'from-sky-500 to-blue-500', glow: 'rgba(14,165,233,0.3)', link: `${basePath}/timetable` },
    { label: 'Users', value: stats?.totalUsers || 0, icon: HiOutlineUserGroup, color: 'from-lime-500 to-green-500', glow: 'rgba(132,204,22,0.3)', link: `${basePath}/users` },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center" style={{ height: '300px' }}>
        <div className="spinner" />
      </div>
    );
  }

  return (
    <div style={{ padding: '8px 0' }}>
      {/* Welcome Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ marginBottom: '40px' }}
      >
        <h1 style={{ fontSize: '1.875rem', fontWeight: 700, color: 'white' }}>
          Welcome back, <span className="bg-gradient-to-r from-primary-400 to-accent-400 bg-clip-text text-transparent">{user?.name}</span>
        </h1>
        <p style={{ color: 'var(--color-dark-400)', fontSize: '0.875rem', marginTop: '10px' }}>
          Here's what's happening in your institution
        </p>
      </motion.div>

      {/* Stats Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
          gap: '24px',
          marginBottom: '48px'
        }}
      >
        {statCards.map((card, index) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.08 }}
            className="glass-card group"
            style={{ padding: '24px', cursor: 'pointer', transition: 'all 0.3s ease' }}
            onClick={() => navigate(card.link)}
            onMouseEnter={(e) => {
              e.currentTarget.style.boxShadow = `0 8px 30px ${card.glow}`;
              e.currentTarget.style.transform = 'scale(1.03)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.boxShadow = 'none';
              e.currentTarget.style.transform = 'scale(1)';
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '16px' }}>
              <div
                className={`bg-gradient-to-br ${card.color}`}
                style={{
                  width: '48px',
                  height: '48px',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'transform 0.3s ease'
                }}
              >
                <card.icon style={{ width: '24px', height: '24px', color: 'white' }} />
              </div>
              <div
                className="group-hover:opacity-100"
                style={{
                  opacity: 0,
                  transition: 'opacity 0.3s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  color: 'var(--color-dark-400)',
                  fontSize: '0.75rem',
                  fontWeight: 500,
                  marginTop: '4px'
                }}
              >
                View <HiOutlineArrowRight style={{ width: '12px', height: '12px' }} />
              </div>
            </div>
            <p style={{ fontSize: '1.875rem', fontWeight: 900, color: 'white', marginBottom: '8px' }}>{card.value}</p>
            <p style={{ color: 'var(--color-dark-400)', fontSize: '0.75rem', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{card.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Recent Activity */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: '32px'
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-card"
          style={{ padding: '28px' }}
        >
          <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'white', marginBottom: '24px' }}>Recent Activity</h2>
          {stats?.recentActivity?.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {stats.recentActivity.map((log, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px', borderRadius: '10px', background: 'rgba(15,23,42,0.3)' }}>
                  <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'rgba(79,70,229,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <span style={{ color: 'var(--color-primary-400)', fontSize: '0.75rem', fontWeight: 700 }}>{log.user?.name?.charAt(0) || '?'}</span>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: '0.875rem', color: 'var(--color-dark-200)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      <span style={{ fontWeight: 500 }}>{log.user?.name || 'System'}</span> — {log.action}
                    </p>
                    <p style={{ fontSize: '0.75rem', color: 'var(--color-dark-500)', marginTop: '4px' }}>{log.module} • {new Date(log.createdAt).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--color-dark-500)', fontSize: '0.875rem' }}>No recent activity</p>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="glass-card"
          style={{ padding: '28px' }}
        >
          <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: 'white', marginBottom: '24px' }}>Recent Logins</h2>
          {stats?.recentLogins?.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {stats.recentLogins.map((login, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px', borderRadius: '10px', background: 'rgba(15,23,42,0.3)' }}>
                  <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'rgba(5,150,105,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <span style={{ color: '#34d399', fontSize: '0.75rem', fontWeight: 700 }}>{login.user?.name?.charAt(0) || '?'}</span>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ fontSize: '0.875rem', color: 'var(--color-dark-200)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 500 }}>{login.user?.name || 'Unknown'}</p>
                    <p style={{ fontSize: '0.75rem', color: 'var(--color-dark-500)', textTransform: 'capitalize', marginTop: '4px' }}>{login.user?.role} • {new Date(login.createdAt).toLocaleString()}</p>
                  </div>
                  <span className="badge badge-success">✓</span>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ color: 'var(--color-dark-500)', fontSize: '0.875rem' }}>No login records</p>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default Dashboard;
