import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import {
  HiOutlineCheckCircle,
  HiOutlineXCircle,
  HiOutlineClock,
  HiOutlineCalendar,
  HiOutlineBookOpen,
  HiOutlineChartBar,
  HiOutlineExclamation,
  HiOutlineFilter,
  HiSearch,
  HiOutlineRefresh,
  HiOutlineAcademicCap
} from 'react-icons/hi';
import { useAuth } from '../../context/AuthContext';
import { getMyAttendance } from '../../services/api';

const PERIOD_TIMES = [
  '09:00 - 10:00',
  '10:00 - 11:00',
  '11:00 - 12:00',
  '12:00 - 01:00',
  '01:00 - 02:00',
  '02:00 - 03:00',
  '03:00 - 04:00',
  '04:00 - 05:00'
];

const StudentAttendance = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [activeView, setActiveView] = useState('subjects'); // 'subjects' | 'history'
  const [subjectSearch, setSubjectSearch] = useState('');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('all');

  const fetchAttendance = async () => {
    setLoading(true);
    try {
      const res = await getMyAttendance();
      setData(res.data.data);
    } catch (error) {
      console.error('Failed to load student attendance:', error);
      toast.error('Failed to load your attendance record');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, []);

  const overall = data?.overall || { totalSessions: 0, present: 0, absent: 0, late: 0, percentage: 0 };
  const subjects = data?.subjects || [];
  const history = data?.history || [];

  // Filtered Subjects
  const filteredSubjects = useMemo(() => {
    return subjects.filter(s => {
      const matchSearch =
        s.subject?.name?.toLowerCase().includes(subjectSearch.toLowerCase()) ||
        s.subject?.code?.toLowerCase().includes(subjectSearch.toLowerCase());
      return matchSearch;
    });
  }, [subjects, subjectSearch]);

  // Filtered History
  const filteredHistory = useMemo(() => {
    return history.filter(item => {
      const matchSubject =
        selectedSubjectFilter === 'all' || item.subject?._id === selectedSubjectFilter;
      const matchStatus =
        selectedStatusFilter === 'all' || item.status === selectedStatusFilter;
      return matchSubject && matchStatus;
    });
  }, [history, selectedSubjectFilter, selectedStatusFilter]);

  // Helper to calculate classes needed to hit 75%
  const getNeededClasses = (present, total) => {
    if (total === 0) return 0;
    const currentPct = (present / total) * 100;
    if (currentPct >= 75) return 0;
    // (present + x) / (total + x) >= 0.75
    // present + x >= 0.75*total + 0.75*x
    // 0.25*x >= 0.75*total - present
    // x >= (3*total - 4*present)
    const needed = Math.ceil(3 * total - 4 * present);
    return needed > 0 ? needed : 0;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 gap-3">
        <div className="spinner" />
        <p className="text-dark-400 text-sm">Loading your attendance records...</p>
      </div>
    );
  }

  const isSafe = overall.percentage >= 75;
  const isWarning = overall.percentage >= 60 && overall.percentage < 75;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary-500/20 to-teal-500/20 border border-primary-500/30 flex items-center justify-center text-primary-400">
              <HiOutlineAcademicCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">My Attendance Record</h1>
              <p className="text-dark-400 text-xs">
                Detailed subject-wise breakdown of lectures attended, missed, and percentages
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Student details pill */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-dark-900/80 border border-dark-800 text-xs">
            <span className="text-dark-400">Roll No:</span>
            <span className="font-mono font-bold text-white">{user?.rollNo || '—'}</span>
            <span className="text-dark-600">|</span>
            <span className="text-dark-400">Div:</span>
            <span className="badge badge-secondary py-0 text-[10px]">{user?.division || 'A'}</span>
            <span className="text-dark-600">|</span>
            <span className="text-dark-400">Sem:</span>
            <span className="text-white font-medium">{user?.semester || 1}</span>
          </div>

          <button
            onClick={fetchAttendance}
            disabled={loading}
            className="btn-secondary text-xs flex items-center gap-1.5"
            title="Refresh Attendance"
          >
            <HiOutlineRefresh className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Top Overview Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Overall Percentage Card */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className={`glass-card p-5 border relative overflow-hidden flex flex-col justify-between ${
            isSafe
              ? 'border-emerald-500/30 bg-emerald-950/10'
              : isWarning
              ? 'border-amber-500/30 bg-amber-950/10'
              : 'border-rose-500/30 bg-rose-950/10'
          }`}
        >
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-dark-300 uppercase tracking-wider">
              Overall Attendance
            </span>
            <span
              className={`badge ${
                isSafe ? 'badge-success' : isWarning ? 'badge-warning' : 'badge-danger'
              }`}
            >
              {isSafe ? 'Eligible' : isWarning ? 'Warning' : 'Shortage'}
            </span>
          </div>

          <div className="my-2 flex items-baseline gap-2">
            <span
              className={`text-4xl font-extrabold ${
                isSafe ? 'text-emerald-400' : isWarning ? 'text-amber-400' : 'text-rose-400'
              }`}
            >
              {overall.percentage}%
            </span>
            <span className="text-xs text-dark-400">min. 75% required</span>
          </div>

          <div className="w-full bg-dark-800/80 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                isSafe ? 'bg-emerald-500' : isWarning ? 'bg-amber-500' : 'bg-rose-500'
              }`}
              style={{ width: `${Math.min(overall.percentage, 100)}%` }}
            />
          </div>

          <p className="text-[11px] text-dark-400 mt-2">
            {isSafe ? (
              <span className="text-emerald-400 flex items-center gap-1">
                <HiOutlineCheckCircle className="w-3.5 h-3.5 shrink-0" />
                Good standing for exams
              </span>
            ) : (
              <span className="text-rose-400 flex items-center gap-1">
                <HiOutlineExclamation className="w-3.5 h-3.5 shrink-0" />
                Below 75% mandatory threshold
              </span>
            )}
          </p>
        </motion.div>

        {/* Lectures Attended (Present) */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="glass-card p-5 flex flex-col justify-between"
        >
          <div className="flex justify-between items-center text-emerald-400">
            <span className="text-xs font-semibold uppercase tracking-wider text-dark-300">
              Lectures Attended
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <HiOutlineCheckCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="my-2">
            <span className="text-3xl font-bold text-white">{overall.present}</span>
            <span className="text-xs text-emerald-400 font-medium ml-1">Present</span>
          </div>
          <p className="text-[11px] text-dark-400">Classes you were marked present</p>
        </motion.div>

        {/* Lectures Missed (Absent) */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-5 flex flex-col justify-between"
        >
          <div className="flex justify-between items-center text-rose-400">
            <span className="text-xs font-semibold uppercase tracking-wider text-dark-300">
              Lectures Missed
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 flex items-center justify-center">
              <HiOutlineXCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="my-2">
            <span className="text-3xl font-bold text-white">{overall.absent}</span>
            <span className="text-xs text-rose-400 font-medium ml-1">Absent</span>
          </div>
          <p className="text-[11px] text-dark-400">Classes missed without attendance</p>
        </motion.div>

        {/* Total Sessions Conducted */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="glass-card p-5 flex flex-col justify-between"
        >
          <div className="flex justify-between items-center text-primary-400">
            <span className="text-xs font-semibold uppercase tracking-wider text-dark-300">
              Total Lectures Held
            </span>
            <div className="w-8 h-8 rounded-lg bg-primary-500/10 flex items-center justify-center">
              <HiOutlineCalendar className="w-4 h-4" />
            </div>
          </div>
          <div className="my-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-white">{overall.totalSessions}</span>
            {overall.late > 0 && (
              <span className="text-xs text-amber-400 font-medium">({overall.late} Late)</span>
            )}
          </div>
          <p className="text-[11px] text-dark-400">Across all semester subjects</p>
        </motion.div>
      </div>

      {/* View Switcher Tabs: 'subjects' | 'history' */}
      <div className="flex items-center justify-between border-b border-dark-800 pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveView('subjects')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeView === 'subjects'
                ? 'bg-primary-600 text-white shadow-md shadow-primary-600/30'
                : 'text-dark-400 hover:text-white hover:bg-dark-800/50'
            }`}
          >
            <HiOutlineBookOpen className="w-4 h-4" />
            Subject-Wise Attendance ({subjects.length})
          </button>
          <button
            onClick={() => setActiveView('history')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeView === 'history'
                ? 'bg-primary-600 text-white shadow-md shadow-primary-600/30'
                : 'text-dark-400 hover:text-white hover:bg-dark-800/50'
            }`}
          >
            <HiOutlineCalendar className="w-4 h-4" />
            Session Attendance History ({history.length})
          </button>
        </div>

        {activeView === 'subjects' && (
          <div className="relative w-full sm:w-64">
            <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500" />
            <input
              type="text"
              placeholder="Search subject..."
              value={subjectSearch}
              onChange={(e) => setSubjectSearch(e.target.value)}
              className="form-input !pl-9 text-xs"
            />
          </div>
        )}
      </div>

      {/* VIEW 1: SUBJECT-WISE ATTENDANCE CARDS & TABLE */}
      {activeView === 'subjects' && (
        <div className="space-y-6">
          {filteredSubjects.length === 0 ? (
            <div className="glass-card p-12 text-center text-dark-400">
              <HiOutlineBookOpen className="w-10 h-10 mx-auto text-dark-600 mb-2" />
              <p className="text-white font-medium text-sm">No Subjects Found</p>
              <p className="text-xs text-dark-500 mt-1">
                No subjects matching your search or no enrolled subjects for this semester.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredSubjects.map((sub, idx) => {
                const pct = sub.percentage;
                const safe = pct >= 75;
                const warning = pct >= 60 && pct < 75;
                const needed = getNeededClasses(sub.present + sub.late, sub.totalSessions);

                return (
                  <motion.div
                    key={sub.subject?._id || idx}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    className="glass-card p-5 flex flex-col justify-between hover:border-primary-500/30 transition-all group"
                  >
                    <div>
                      {/* Top Bar: Code & Type & Status */}
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="badge badge-primary font-mono text-[11px]">
                            {sub.subject?.code}
                          </span>
                          <span
                            className={`badge text-[10px] uppercase ${
                              sub.subject?.type === 'lab' ? 'badge-success' : 'badge-info'
                            }`}
                          >
                            {sub.subject?.type || 'Theory'}
                          </span>
                        </div>
                        <span
                          className={`badge text-xs font-bold ${
                            sub.totalSessions === 0
                              ? 'badge-secondary'
                              : safe
                              ? 'badge-success'
                              : warning
                              ? 'badge-warning'
                              : 'badge-danger'
                          }`}
                        >
                          {sub.totalSessions === 0 ? 'No Classes' : `${pct}%`}
                        </span>
                      </div>

                      {/* Subject Name */}
                      <h3 className="text-base font-bold text-white group-hover:text-primary-400 transition-colors line-clamp-1 mb-1">
                        {sub.subject?.name}
                      </h3>
                      <p className="text-xs text-dark-400 mb-4 flex items-center gap-1">
                        <span>Faculty:</span>
                        <span className="text-dark-300 font-medium">{sub.faculty}</span>
                      </p>

                      {/* Visual Progress Bar */}
                      <div className="w-full bg-dark-800/80 rounded-full h-2 mb-4 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${
                            sub.totalSessions === 0
                              ? 'bg-dark-600'
                              : safe
                              ? 'bg-emerald-500'
                              : warning
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                          }`}
                          style={{ width: `${Math.min(pct, 100)}%` }}
                        />
                      </div>

                      {/* Headcount Stat Grid for this Subject */}
                      <div className="grid grid-cols-3 gap-2 py-2.5 px-3 rounded-xl bg-dark-800/40 border border-dark-700/40 text-center mb-3">
                        <div>
                          <span className="text-[10px] text-emerald-400 uppercase tracking-wider block font-medium">
                            Present
                          </span>
                          <span className="text-base font-bold text-emerald-400">
                            {sub.present}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-rose-400 uppercase tracking-wider block font-medium">
                            Absent
                          </span>
                          <span className="text-base font-bold text-rose-400">
                            {sub.absent}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-dark-300 uppercase tracking-wider block font-medium">
                            Total Held
                          </span>
                          <span className="text-base font-bold text-white">
                            {sub.totalSessions}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Helper Note */}
                    <div className="pt-3 border-t border-dark-800/60 text-xs">
                      {sub.totalSessions === 0 ? (
                        <span className="text-dark-500">No attendance taken yet</span>
                      ) : safe ? (
                        <span className="text-emerald-400 flex items-center gap-1">
                          <HiOutlineCheckCircle className="w-3.5 h-3.5" />
                          Attendance on track
                        </span>
                      ) : (
                        <div className="text-amber-400 flex items-center gap-1">
                          <HiOutlineExclamation className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Attend next <strong className="font-bold underline">{needed}</strong>{' '}
                            {needed === 1 ? 'class' : 'classes'} to reach 75%
                          </span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: SESSION ATTENDANCE HISTORY */}
      {activeView === 'history' && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="glass-card p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              {/* Subject Filter */}
              <div>
                <select
                  value={selectedSubjectFilter}
                  onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                  className="form-input text-xs py-1.5"
                >
                  <option value="all">All Subjects</option>
                  {subjects.map(s => (
                    <option key={s.subject?._id} value={s.subject?._id}>
                      {s.subject?.code} - {s.subject?.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Filter */}
              <div>
                <select
                  value={selectedStatusFilter}
                  onChange={(e) => setSelectedStatusFilter(e.target.value)}
                  className="form-input text-xs py-1.5"
                >
                  <option value="all">All Statuses</option>
                  <option value="present">Present Only</option>
                  <option value="absent">Absent Only</option>
                  <option value="late">Late Only</option>
                </select>
              </div>
            </div>

            <span className="text-xs text-dark-400">
              Showing <strong className="text-white">{filteredHistory.length}</strong> sessions
            </span>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="glass-card p-12 text-center text-dark-400">
              <HiOutlineCalendar className="w-10 h-10 mx-auto text-dark-600 mb-2" />
              <p className="text-white font-medium text-sm">No Attendance Sessions Found</p>
              <p className="text-xs text-dark-500 mt-1">
                No session logs match your selected filter criteria.
              </p>
            </div>
          ) : (
            <div className="glass-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-dark-900/80 text-dark-300 uppercase tracking-wider text-[11px] border-b border-dark-800">
                    <tr>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Period / Time</th>
                      <th className="py-3 px-4">Subject</th>
                      <th className="py-3 px-4">Faculty</th>
                      <th className="py-3 px-4 text-center">Your Status</th>
                      <th className="py-3 px-4">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dark-800/60">
                    {filteredHistory.map((item) => {
                      const formattedDate = new Date(item.date).toLocaleDateString('en-US', {
                        weekday: 'short',
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      });

                      return (
                        <tr key={item._id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3 px-4 font-medium text-white whitespace-nowrap">
                            {formattedDate}
                          </td>
                          <td className="py-3 px-4 text-dark-300 whitespace-nowrap">
                            <span className="font-semibold text-white">Period {item.period}</span>
                            <span className="text-[11px] text-dark-500 block">
                              {PERIOD_TIMES[item.period - 1] || 'Session'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-bold text-white block">
                              {item.subject?.name}
                            </span>
                            <span className="font-mono text-[11px] text-primary-400">
                              {item.subject?.code}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-dark-300 whitespace-nowrap">
                            {item.faculty}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span
                              className={`badge capitalize font-bold ${
                                item.status === 'present'
                                  ? 'badge-success'
                                  : item.status === 'absent'
                                  ? 'badge-danger'
                                  : 'badge-warning'
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-dark-400 italic">
                            {item.remarks ? `"${item.remarks}"` : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default StudentAttendance;
