import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import {
  HiOutlineCheckCircle,
  HiOutlineXCircle,
  HiOutlineClock,
  HiOutlineCalendar,
  HiOutlineUserGroup,
  HiOutlineClipboardCheck,
  HiSearch,
  HiOutlineFilter,
  HiOutlineTrash,
  HiOutlineEye,
  HiOutlineChartBar,
  HiOutlineBookOpen,
  HiOutlineRefresh,
  HiOutlineX
} from 'react-icons/hi';
import { useAuth } from '../../context/AuthContext';
import {
  getFaculties,
  getSubjects,
  getStudentsForAttendance,
  saveAttendance,
  getAttendanceRecords,
  deleteAttendanceRecord,
  getAttendanceSummary
} from '../../services/api';

const PERIOD_TIMES = [
  '09:00 - 10:00',
  '10:00 - 11:00',
  '11:00 - 12:00',
  '12:00 - 01:00 (Break)',
  '01:00 - 02:00',
  '02:00 - 03:00',
  '03:00 - 04:00',
  '04:00 - 05:00'
];

const FacultyAttendance = () => {
  const { user, isAdmin } = useAuth();

  // Active Tab: 'take' | 'history' | 'summary'
  const [activeTab, setActiveTab] = useState('take');

  // Faculty and Subjects state
  const [facultyProfile, setFacultyProfile] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [loadingSubjects, setLoadingSubjects] = useState(true);

  // Take Attendance Form state
  const [attendanceDate, setAttendanceDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [period, setPeriod] = useState(1);
  const [selectedDivision, setSelectedDivision] = useState('');
  const [availableDivisions, setAvailableDivisions] = useState([]);
  const [remarks, setRemarks] = useState('');
  const [students, setStudents] = useState([]);
  const [attendanceMap, setAttendanceMap] = useState({}); // { [studentId]: 'present' | 'absent' | 'late' }
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [savingAttendance, setSavingAttendance] = useState(false);
  const [searchStudent, setSearchStudent] = useState('');

  // History Tab state
  const [historyRecords, setHistoryRecords] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [selectedHistoryItem, setSelectedHistoryItem] = useState(null); // for detail modal

  // Summary Tab state
  const [summaryData, setSummaryData] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [summarySearch, setSummarySearch] = useState('');

  // 1. Load Faculty Profile and their assigned subjects
  useEffect(() => {
    const fetchInitialData = async () => {
      setLoadingSubjects(true);
      try {
        let facultyId = null;
        if (!isAdmin) {
          const profileRes = await getFaculties({ user: user._id });
          if (profileRes.data.data && profileRes.data.data.length > 0) {
            const faculty = profileRes.data.data[0];
            setFacultyProfile(faculty);
            facultyId = faculty._id;
          }
        }

        // Fetch subjects
        const params = facultyId ? { faculty: facultyId } : {};
        let subRes = await getSubjects(params);
        let subjectList = subRes.data.data || [];

        // If faculty has no specific assigned subjects yet, load all subjects for them
        if (subjectList.length === 0) {
          subRes = await getSubjects();
          subjectList = subRes.data.data || [];
        }

        setSubjects(subjectList);
        if (subjectList.length > 0) {
          setSelectedSubjectId(subjectList[0]._id);
        }
      } catch (error) {
        console.error('Failed to load initial attendance data:', error);
        toast.error('Failed to load subjects for attendance');
      } finally {
        setLoadingSubjects(false);
      }
    };

    if (user?._id) {
      fetchInitialData();
    }
  }, [user, isAdmin]);

  // 2. Fetch Students when selectedSubjectId or division changes
  useEffect(() => {
    if (!selectedSubjectId) {
      setStudents([]);
      setAttendanceMap({});
      return;
    }

    const fetchStudents = async () => {
      setLoadingStudents(true);
      try {
        const params = { subjectId: selectedSubjectId };
        if (selectedDivision) {
          params.division = selectedDivision;
        }
        const res = await getStudentsForAttendance(params);
        const studentList = res.data.data || [];
        setStudents(studentList);
        setAvailableDivisions(res.data.divisions || []);

        // Initialize attendance map: default everyone to 'present'
        const initialMap = {};
        studentList.forEach(s => {
          initialMap[s._id] = 'present';
        });
        setAttendanceMap(initialMap);
      } catch (error) {
        console.error('Failed to fetch students:', error);
        toast.error(error.response?.data?.message || 'Failed to fetch students for this subject');
      } finally {
        setLoadingStudents(false);
      }
    };

    fetchStudents();
  }, [selectedSubjectId, selectedDivision]);

  // 3. Fetch History when tab switches to 'history' or subject changes
  const fetchHistory = async () => {
    if (!selectedSubjectId) return;
    setLoadingHistory(true);
    try {
      const res = await getAttendanceRecords({
        subjectId: selectedSubjectId,
        division: selectedDivision || undefined
      });
      setHistoryRecords(res.data.data || []);
    } catch (error) {
      console.error('Failed to load attendance history:', error);
      toast.error('Failed to load attendance history');
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'history') {
      fetchHistory();
    } else if (activeTab === 'summary') {
      fetchSummary();
    }
  }, [activeTab, selectedSubjectId, selectedDivision]);

  // 4. Fetch Summary Analytics
  const fetchSummary = async () => {
    if (!selectedSubjectId) return;
    setLoadingSummary(true);
    try {
      const res = await getAttendanceSummary({
        subjectId: selectedSubjectId,
        division: selectedDivision || undefined
      });
      setSummaryData(res.data.data || null);
    } catch (error) {
      console.error('Failed to load attendance summary:', error);
      toast.error('Failed to load attendance summary');
    } finally {
      setLoadingSummary(false);
    }
  };

  // Status Handlers
  const setStudentStatus = (studentId, status) => {
    setAttendanceMap(prev => ({
      ...prev,
      [studentId]: status
    }));
  };

  const markAll = (status) => {
    const updated = {};
    students.forEach(s => {
      updated[s._id] = status;
    });
    setAttendanceMap(updated);
  };

  // Submit Attendance
  const handleSaveAttendance = async (e) => {
    e.preventDefault();

    if (!selectedSubjectId) {
      toast.error('Please select a subject');
      return;
    }
    if (students.length === 0) {
      toast.error('No students available to take attendance');
      return;
    }

    const records = students.map(s => ({
      student: s._id,
      status: attendanceMap[s._id] || 'present'
    }));

    setSavingAttendance(true);
    try {
      const res = await saveAttendance({
        subjectId: selectedSubjectId,
        date: attendanceDate,
        period,
        division: selectedDivision || undefined,
        records,
        remarks
      });

      toast.success(res.data.message || 'Attendance recorded successfully!');
      // Refresh history if already loaded
      if (activeTab === 'history') fetchHistory();
    } catch (error) {
      console.error('Save attendance error:', error);
      toast.error(error.response?.data?.message || 'Failed to record attendance');
    } finally {
      setSavingAttendance(false);
    }
  };

  // Delete attendance record
  const handleDeleteRecord = async (recordId) => {
    if (!window.confirm('Are you sure you want to delete this attendance record?')) return;
    try {
      await deleteAttendanceRecord(recordId);
      toast.success('Attendance record deleted');
      fetchHistory();
      if (selectedHistoryItem?._id === recordId) {
        setSelectedHistoryItem(null);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete record');
    }
  };

  // Selected Subject Details
  const currentSubject = useMemo(() => {
    return subjects.find(s => s._id === selectedSubjectId);
  }, [subjects, selectedSubjectId]);

  // Compute live counts
  const stats = useMemo(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    Object.values(attendanceMap).forEach(status => {
      if (status === 'present') present++;
      else if (status === 'absent') absent++;
      else if (status === 'late') late++;
    });
    const total = students.length;
    const rate = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
    return { total, present, absent, late, rate };
  }, [attendanceMap, students]);

  // Filtered students for Take Attendance
  const filteredStudents = useMemo(() => {
    if (!searchStudent) return students;
    const q = searchStudent.toLowerCase();
    return students.filter(s =>
      s.name?.toLowerCase().includes(q) ||
      s.rollNo?.toLowerCase().includes(q) ||
      s.enrollmentNo?.toLowerCase().includes(q)
    );
  }, [students, searchStudent]);

  if (loadingSubjects) {
    return (
      <div className="flex flex-col items-center justify-center p-20 gap-3">
        <div className="spinner" />
        <p className="text-dark-400 text-sm">Loading attendance system...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Banner & Title */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <HiOutlineClipboardCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Student Attendance</h1>
              <p className="text-dark-400 text-xs">Record and monitor attendance for your class lectures and labs</p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-dark-900/80 rounded-xl border border-dark-800">
          <button
            onClick={() => setActiveTab('take')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'take'
                ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/30'
                : 'text-dark-400 hover:text-dark-200 hover:bg-white/5'
            }`}
          >
            <HiOutlineCheckCircle className="w-4 h-4" />
            Take Attendance
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'history'
                ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/30'
                : 'text-dark-400 hover:text-dark-200 hover:bg-white/5'
            }`}
          >
            <HiOutlineCalendar className="w-4 h-4" />
            History Log
          </button>
          <button
            onClick={() => setActiveTab('summary')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === 'summary'
                ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/30'
                : 'text-dark-400 hover:text-dark-200 hover:bg-white/5'
            }`}
          >
            <HiOutlineChartBar className="w-4 h-4" />
            Summary & Analytics
          </button>
        </div>
      </div>

      {/* Global Subject & Division Selector Strip */}
      <div className="glass-card p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          {/* Subject Dropdown */}
          <div className="lg:col-span-2">
            <label className="form-label text-xs">Class Subject</label>
            <div className="relative">
              <select
                value={selectedSubjectId}
                onChange={(e) => {
                  setSelectedSubjectId(e.target.value);
                  setSelectedDivision('');
                }}
                className="form-input text-sm"
              >
                {subjects.map(sub => (
                  <option key={sub._id} value={sub._id}>
                    {sub.code} - {sub.name} ({sub.course?.code || 'Course'} • Sem {sub.semester?.number || sub.semester || 1})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Division Selector */}
          <div>
            <label className="form-label text-xs">Division / Section</label>
            <select
              value={selectedDivision}
              onChange={(e) => setSelectedDivision(e.target.value)}
              className="form-input text-sm"
            >
              <option value="">All Divisions</option>
              {availableDivisions.map(div => (
                <option key={div} value={div}>Division {div}</option>
              ))}
            </select>
          </div>

          {/* Subject Metadata Card */}
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-dark-800/40 border border-dark-700/40 text-xs">
            <div className="w-7 h-7 rounded-lg bg-primary-500/15 flex items-center justify-center text-primary-400 shrink-0">
              <HiOutlineBookOpen className="w-4 h-4" />
            </div>
            <div className="truncate">
              <span className="text-white font-medium block truncate">
                {currentSubject?.name || 'Subject'}
              </span>
              <span className="text-dark-400 capitalize text-[11px]">
                {currentSubject?.type || 'Theory'} • {currentSubject?.course?.code || 'CS'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* TAB 1: TAKE ATTENDANCE */}
      {activeTab === 'take' && (
        <div className="space-y-6">
          {/* Session Parameters & Live Attendance Stats */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Session Settings */}
            <div className="glass-card p-5 space-y-4">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <HiOutlineCalendar className="w-4 h-4 text-primary-400" />
                Session Details
              </h2>

              <div>
                <label className="form-label text-xs">Session Date</label>
                <input
                  type="date"
                  value={attendanceDate}
                  onChange={(e) => setAttendanceDate(e.target.value)}
                  className="form-input text-sm"
                  max={new Date().toISOString().split('T')[0]}
                  required
                />
              </div>

              <div>
                <label className="form-label text-xs">Period / Time Slot</label>
                <select
                  value={period}
                  onChange={(e) => setPeriod(Number(e.target.value))}
                  className="form-input text-sm"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map(p => (
                    <option key={p} value={p}>
                      Period {p} ({PERIOD_TIMES[p - 1]})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label text-xs">Topic / Remarks (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Unit 2 Discussion, Lab Practical"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="form-input text-sm"
                />
              </div>
            </div>

            {/* Live Stats Counter */}
            <div className="glass-card p-5 lg:col-span-2 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    <HiOutlineChartBar className="w-4 h-4 text-emerald-400" />
                    Live Class Headcount
                  </h2>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-primary-500/10 text-primary-400 border border-primary-500/20 font-medium">
                    {stats.rate}% Present
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-dark-800/60 border border-dark-700/60">
                    <span className="text-[11px] text-dark-400 uppercase tracking-wider block mb-1">Enrolled</span>
                    <span className="text-2xl font-bold text-white">{stats.total}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                    <span className="text-[11px] text-emerald-400 uppercase tracking-wider block mb-1">Present</span>
                    <span className="text-2xl font-bold text-emerald-400">{stats.present}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
                    <span className="text-[11px] text-rose-400 uppercase tracking-wider block mb-1">Absent</span>
                    <span className="text-2xl font-bold text-rose-400">{stats.absent}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                    <span className="text-[11px] text-amber-400 uppercase tracking-wider block mb-1">Late</span>
                    <span className="text-2xl font-bold text-amber-400">{stats.late}</span>
                  </div>
                </div>
              </div>

              {/* Quick Actions Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-dark-800/60 mt-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => markAll('present')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 border border-emerald-500/30 text-xs font-medium transition-colors"
                  >
                    Mark All Present
                  </button>
                  <button
                    type="button"
                    onClick={() => markAll('absent')}
                    className="px-3 py-1.5 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-medium transition-colors"
                  >
                    Mark All Absent
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleSaveAttendance}
                  disabled={savingAttendance || students.length === 0}
                  className="btn-primary py-2 px-6 shadow-lg shadow-primary-600/30 text-xs"
                >
                  {savingAttendance ? (
                    <span className="flex items-center gap-2">
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Saving...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2 font-semibold">
                      <HiOutlineCheckCircle className="w-4 h-4" />
                      Save Attendance
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Students Attendance List */}
          <div className="glass-card p-5 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <HiOutlineUserGroup className="w-4 h-4 text-primary-400" />
                  Student Roll Call ({filteredStudents.length} Students)
                </h3>
                <p className="text-xs text-dark-400">Click Present, Absent, or Late for each student</p>
              </div>

              {/* Student Search Box */}
              <div className="relative w-full sm:w-64">
                <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500" />
                <input
                  type="text"
                  placeholder="Filter student name or roll..."
                  value={searchStudent}
                  onChange={(e) => setSearchStudent(e.target.value)}
                  className="form-input !pl-9 text-xs"
                />
              </div>
            </div>

            {loadingStudents ? (
              <div className="flex justify-center p-12">
                <div className="spinner" />
              </div>
            ) : filteredStudents.length === 0 ? (
              <div className="p-12 text-center text-dark-400">
                <HiOutlineUserGroup className="w-10 h-10 mx-auto text-dark-600 mb-2" />
                <p className="text-white font-medium text-sm">No Students Found</p>
                <p className="text-xs text-dark-500 mt-1">
                  No active students enrolled in this course & semester.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[600px] overflow-y-auto pr-1">
                {filteredStudents.map((student) => {
                  const status = attendanceMap[student._id] || 'present';
                  return (
                    <motion.div
                      key={student._id}
                      layout
                      className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                        status === 'present'
                          ? 'bg-emerald-950/20 border-emerald-500/25'
                          : status === 'absent'
                          ? 'bg-rose-950/20 border-rose-500/25'
                          : 'bg-amber-950/20 border-amber-500/25'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                            status === 'present'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : status === 'absent'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {student.rollNo || '—'}
                        </div>
                        <div className="truncate">
                          <p className="text-sm font-semibold text-white truncate leading-tight">
                            {student.name}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-dark-400">
                            {student.enrollmentNo && (
                              <span className="font-mono text-dark-300">{student.enrollmentNo}</span>
                            )}
                            {student.division && (
                              <span className="badge badge-secondary py-0 px-1 text-[10px]">
                                Div {student.division}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* 3-State Toggle Button Group */}
                      <div className="flex items-center gap-1 shrink-0 bg-dark-900/60 p-1 rounded-lg border border-dark-700/60">
                        <button
                          type="button"
                          onClick={() => setStudentStatus(student._id, 'present')}
                          className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 transition-all ${
                            status === 'present'
                              ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/30'
                              : 'text-dark-400 hover:text-emerald-400'
                          }`}
                          title="Mark Present"
                        >
                          <HiOutlineCheckCircle className="w-3.5 h-3.5" />
                          <span>P</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setStudentStatus(student._id, 'absent')}
                          className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 transition-all ${
                            status === 'absent'
                              ? 'bg-rose-500 text-white shadow-md shadow-rose-500/30'
                              : 'text-dark-400 hover:text-rose-400'
                          }`}
                          title="Mark Absent"
                        >
                          <HiOutlineXCircle className="w-3.5 h-3.5" />
                          <span>A</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setStudentStatus(student._id, 'late')}
                          className={`px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1 transition-all ${
                            status === 'late'
                              ? 'bg-amber-500 text-white shadow-md shadow-amber-500/30'
                              : 'text-dark-400 hover:text-amber-400'
                          }`}
                          title="Mark Late"
                        >
                          <HiOutlineClock className="w-3.5 h-3.5" />
                          <span>L</span>
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: ATTENDANCE HISTORY LOG */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-base font-bold text-white">Attendance Records</h2>
              <p className="text-xs text-dark-400">Previous sessions recorded for this subject</p>
            </div>
            <button
              onClick={fetchHistory}
              disabled={loadingHistory}
              className="btn-secondary text-xs flex items-center gap-1.5"
            >
              <HiOutlineRefresh className={`w-4 h-4 ${loadingHistory ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {loadingHistory ? (
            <div className="flex justify-center p-16">
              <div className="spinner" />
            </div>
          ) : historyRecords.length === 0 ? (
            <div className="glass-card p-12 text-center text-dark-400">
              <HiOutlineCalendar className="w-10 h-10 mx-auto text-dark-600 mb-2" />
              <p className="text-white font-medium text-sm">No Attendance Records Yet</p>
              <p className="text-xs text-dark-500 mt-1">
                You haven't saved any attendance records for this subject yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {historyRecords.map((record) => {
                const total = record.records?.length || 0;
                const present = record.totalPresent || 0;
                const absent = record.totalAbsent || 0;
                const late = record.totalLate || 0;
                const rate = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
                const formattedDate = new Date(record.date).toLocaleDateString('en-US', {
                  weekday: 'short',
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric'
                });

                return (
                  <motion.div
                    key={record._id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-card p-4 flex flex-col justify-between hover:border-primary-500/30 transition-all group"
                  >
                    <div>
                      <div className="flex justify-between items-start gap-2 mb-2">
                        <div>
                          <span className="text-sm font-bold text-white block">
                            {formattedDate}
                          </span>
                          <span className="text-xs text-primary-400">
                            Period {record.period} {record.division ? `• Div ${record.division}` : ''}
                          </span>
                        </div>
                        <span
                          className={`badge ${
                            rate >= 75 ? 'badge-success' : rate >= 50 ? 'badge-warning' : 'badge-danger'
                          }`}
                        >
                          {rate}%
                        </span>
                      </div>

                      {record.remarks && (
                        <p className="text-xs text-dark-300 italic mb-3 line-clamp-1">
                          "{record.remarks}"
                        </p>
                      )}

                      <div className="grid grid-cols-3 gap-2 py-2 border-t border-dark-800/60 my-2 text-center text-xs">
                        <div className="p-1.5 rounded-lg bg-emerald-500/10">
                          <span className="text-[10px] text-emerald-400 block font-medium">Present</span>
                          <span className="text-sm font-bold text-emerald-400">{present}</span>
                        </div>
                        <div className="p-1.5 rounded-lg bg-rose-500/10">
                          <span className="text-[10px] text-rose-400 block font-medium">Absent</span>
                          <span className="text-sm font-bold text-rose-400">{absent}</span>
                        </div>
                        <div className="p-1.5 rounded-lg bg-amber-500/10">
                          <span className="text-[10px] text-amber-400 block font-medium">Late</span>
                          <span className="text-sm font-bold text-amber-400">{late}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-dark-800/60">
                      <button
                        onClick={() => setSelectedHistoryItem(record)}
                        className="text-xs font-medium text-primary-400 hover:text-primary-300 flex items-center gap-1"
                      >
                        <HiOutlineEye className="w-3.5 h-3.5" />
                        View Student List
                      </button>
                      <button
                        onClick={() => handleDeleteRecord(record._id)}
                        className="text-dark-500 hover:text-rose-400 p-1.5 rounded transition-colors"
                        title="Delete Session Record"
                      >
                        <HiOutlineTrash className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SUMMARY & STUDENT ANALYTICS */}
      {activeTab === 'summary' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-base font-bold text-white">Subject Attendance Summary</h2>
              <p className="text-xs text-dark-400">
                Total Sessions Conducted: <span className="text-white font-semibold">{summaryData?.totalSessions || 0}</span>
              </p>
            </div>

            {/* Search filter for summary */}
            <div className="relative w-full sm:w-64">
              <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500" />
              <input
                type="text"
                placeholder="Search roll no or name..."
                value={summarySearch}
                onChange={(e) => setSummarySearch(e.target.value)}
                className="form-input !pl-9 text-xs"
              />
            </div>
          </div>

          {loadingSummary ? (
            <div className="flex justify-center p-16">
              <div className="spinner" />
            </div>
          ) : !summaryData || summaryData.students.length === 0 ? (
            <div className="glass-card p-12 text-center text-dark-400">
              <HiOutlineChartBar className="w-10 h-10 mx-auto text-dark-600 mb-2" />
              <p className="text-white font-medium text-sm">No Attendance Data Available</p>
              <p className="text-xs text-dark-500 mt-1">
                Take attendance first to see overall student analytics and percentages.
              </p>
            </div>
          ) : (
            <div className="glass-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-dark-900/80 text-dark-300 uppercase tracking-wider text-[11px] border-b border-dark-800">
                    <tr>
                      <th className="py-3 px-4">Roll No</th>
                      <th className="py-3 px-4">Student Name</th>
                      <th className="py-3 px-4 text-center">Attended</th>
                      <th className="py-3 px-4 text-center">Absent</th>
                      <th className="py-3 px-4 text-center">Late</th>
                      <th className="py-3 px-4 text-center">Total Sessions</th>
                      <th className="py-3 px-4 text-right">Attendance %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-dark-800/60">
                    {summaryData.students
                      .filter(s =>
                        s.student?.name?.toLowerCase().includes(summarySearch.toLowerCase()) ||
                        s.student?.rollNo?.toLowerCase().includes(summarySearch.toLowerCase())
                      )
                      .map((item) => {
                        const pct = item.percentage;
                        return (
                          <tr key={item.student?._id} className="hover:bg-white/[0.02] transition-colors">
                            <td className="py-3 px-4 font-mono font-bold text-white">
                              {item.student?.rollNo || '—'}
                            </td>
                            <td className="py-3 px-4">
                              <span className="font-medium text-white block">
                                {item.student?.name}
                              </span>
                              <span className="text-[11px] text-dark-400 font-mono">
                                {item.student?.enrollmentNo}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-center font-bold text-emerald-400">
                              {item.present}
                            </td>
                            <td className="py-3 px-4 text-center font-bold text-rose-400">
                              {item.absent}
                            </td>
                            <td className="py-3 px-4 text-center font-bold text-amber-400">
                              {item.late}
                            </td>
                            <td className="py-3 px-4 text-center text-dark-300">
                              {item.total}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <span
                                className={`badge ${
                                  pct >= 75 ? 'badge-success' : pct >= 60 ? 'badge-warning' : 'badge-danger'
                                }`}
                              >
                                {pct}%
                              </span>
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

      {/* DETAIL MODAL: View Student Breakdown for a Historical Session */}
      <AnimatePresence>
        {selectedHistoryItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="modal-overlay"
            onClick={() => setSelectedHistoryItem(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="modal-content max-w-2xl max-h-[85vh] flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-4 border-b border-dark-800">
                <div>
                  <h3 className="text-base font-bold text-white">Session Attendance Details</h3>
                  <p className="text-xs text-dark-400">
                    {new Date(selectedHistoryItem.date).toLocaleDateString()} • Period {selectedHistoryItem.period}
                    {selectedHistoryItem.division ? ` • Div ${selectedHistoryItem.division}` : ''}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedHistoryItem(null)}
                  className="p-1.5 rounded-lg hover:bg-white/5 text-dark-400 hover:text-white"
                >
                  <HiOutlineX className="w-5 h-5" />
                </button>
              </div>

              {/* Headcount banner */}
              <div className="grid grid-cols-3 gap-3 my-4">
                <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-center">
                  <span className="text-[10px] text-emerald-400 uppercase tracking-wider block">Present</span>
                  <span className="text-lg font-bold text-emerald-400">{selectedHistoryItem.totalPresent}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-center">
                  <span className="text-[10px] text-rose-400 uppercase tracking-wider block">Absent</span>
                  <span className="text-lg font-bold text-rose-400">{selectedHistoryItem.totalAbsent}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-center">
                  <span className="text-[10px] text-amber-400 uppercase tracking-wider block">Late</span>
                  <span className="text-lg font-bold text-amber-400">{selectedHistoryItem.totalLate}</span>
                </div>
              </div>

              {/* Student List */}
              <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-[350px]">
                {selectedHistoryItem.records?.map((rec, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-dark-800/40 border border-dark-700/40 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-bold text-white w-8">
                        {rec.student?.rollNo || '—'}
                      </span>
                      <div>
                        <span className="font-medium text-white block">{rec.student?.name}</span>
                        <span className="text-[10px] text-dark-400">{rec.student?.enrollmentNo}</span>
                      </div>
                    </div>
                    <span
                      className={`badge capitalize ${
                        rec.status === 'present'
                          ? 'badge-success'
                          : rec.status === 'absent'
                          ? 'badge-danger'
                          : 'badge-warning'
                      }`}
                    >
                      {rec.status}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-dark-800 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedHistoryItem(null)}
                  className="btn-secondary text-xs px-4"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FacultyAttendance;
