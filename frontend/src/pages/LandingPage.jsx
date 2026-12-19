import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HiOutlineShieldCheck, HiOutlineUsers, HiOutlineAcademicCap } from 'react-icons/hi';

const LandingPage = () => {
  const portals = [
    {
      title: 'Admin Portal',
      description: 'Manage timetables, faculty, departments and institutional resources.',
      icon: HiOutlineShieldCheck,
      link: '/admin/login',
      gradient: 'from-indigo-600 to-purple-600',
      shadowColor: 'rgba(99,102,241,0.4)'
    },
    {
      title: 'Faculty Portal',
      description: 'View your schedule, assigned subjects, and receive notifications.',
      icon: HiOutlineUsers,
      link: '/faculty/login',
      gradient: 'from-emerald-600 to-teal-600',
      shadowColor: 'rgba(16,185,129,0.4)'
    },
    {
      title: 'Student Portal',
      description: 'Access your class timetable and stay updated with changes.',
      icon: HiOutlineAcademicCap,
      link: '/student/login',
      gradient: 'from-amber-500 to-orange-600',
      shadowColor: 'rgba(245,158,11,0.4)'
    }
  ];

  return (
    <div className="auth-bg min-h-screen flex flex-col items-center px-4 py-6">
      {/* Floating orbs */}
      <div className="fixed top-20 left-20 w-72 h-72 bg-primary-600/10 rounded-full blur-3xl animate-float pointer-events-none" />
      <div className="fixed bottom-20 right-20 w-96 h-96 bg-accent-600/8 rounded-full blur-3xl animate-float pointer-events-none" style={{ animationDelay: '1s' }} />

      <div className="flex-grow flex flex-col items-center justify-center w-full py-12">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center mb-12"
      >
        <div className="inline-flex items-center gap-3 mb-6">
          <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center glow-primary">
            <span className="text-white font-black text-xl">ST</span>
          </div>
        </div>
        <h1 className="text-4xl md:text-5xl font-black text-white mb-4">
          Smart <span className="bg-gradient-to-r from-primary-400 to-accent-400 bg-clip-text text-transparent">Timetable</span>
        </h1>
        <p className="text-dark-400 text-lg max-w-lg mx-auto">
          Intelligent Academic Timetable Management System with Biometric Authentication
        </p>
      </motion.div>

      {/* Portal Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl w-full">
        {portals.map((portal, index) => (
          <motion.div
            key={portal.title}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 + index * 0.15 }}
          >
            <Link
              to={portal.link}
              className="flex flex-col h-full items-center glass-card p-8 text-center group hover:scale-[1.03] transition-all duration-300"
              style={{ '--hover-shadow': portal.shadowColor }}
              onMouseEnter={(e) => {
                e.currentTarget.style.boxShadow = `0 8px 40px ${portal.shadowColor}`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div className={`w-16 h-16 mx-auto mb-5 rounded-2xl bg-gradient-to-br ${portal.gradient} flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                <portal.icon className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">{portal.title}</h2>
              <p className="text-dark-400 text-sm leading-relaxed">{portal.description}</p>
              <div className={`mt-auto pt-5 inline-flex items-center gap-2 text-sm font-semibold bg-gradient-to-r ${portal.gradient} bg-clip-text text-transparent`}>
                Login →
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
      </div>

      {/* Footer */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="mt-auto text-dark-600 text-xs pb-4 text-center"
      >
        © 2024 Smart Timetable Allotment System • Biometric Secured
      </motion.p>
    </div>
  );
};

export default LandingPage;
