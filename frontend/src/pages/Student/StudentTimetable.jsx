import { useState, useEffect, useMemo } from 'react';
import React from 'react';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import {
  HiOutlineCalendar,
  HiOutlineAcademicCap,
  HiOutlineClock,
  HiOutlinePrinter,
  HiOutlineRefresh,
  HiOutlineLocationMarker,
  HiOutlineUser
} from 'react-icons/hi';
import { useAuth } from '../../context/AuthContext';
import { getStudentTimetable } from '../../services/api';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIMESLOTS = [
  '09:00 - 10:00',
  '10:00 - 11:00',
  '11:00 - 12:00',
  '12:00 - 01:00',
  '01:00 - 02:00',
  '02:00 - 03:00',
  '03:00 - 04:00',
  '04:00 - 05:00'
];

const StudentTimetable = () => {
  const { user } = useAuth();
  const [timetable, setTimetable] = useState(null);
  const [availableTimetables, setAvailableTimetables] = useState([]);
  const [selectedSemesterId, setSelectedSemesterId] = useState('');
  const [loading, setLoading] = useState(true);

  // Current day of the week (e.g. "Wednesday")
  const todayDayName = useMemo(() => {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[new Date().getDay()];
  }, []);

  const fetchTimetable = async (semesterId) => {
    setLoading(true);
    try {
      const params = semesterId ? { semesterId } : {};
      const res = await getStudentTimetable(params);
      setTimetable(res.data.data);
      if (res.data.availableTimetables) {
        setAvailableTimetables(res.data.availableTimetables);
      }
      if (res.data.data?.semester?._id && !selectedSemesterId) {
        setSelectedSemesterId(res.data.data.semester._id);
      }
    } catch (error) {
      console.error('Failed to load student timetable:', error);
      toast.error('Failed to load class timetable');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimetable(selectedSemesterId || undefined);
  }, [selectedSemesterId]);

  // Helper to extract slot for a given day and time slot
  const getSlot = (day, timeSlotStr) => {
    if (!timetable?.schedule) return null;
    const daySchedule = timetable.schedule.find(
      s => s.day?.toLowerCase() === day.toLowerCase()
    );
    if (!daySchedule?.slots) return null;

    const slotIndex = TIMESLOTS.indexOf(timeSlotStr);
    if (slotIndex === -1) return null;
    const periodNum = slotIndex + 1;

    const slot = daySchedule.slots.find(sl => sl.period === periodNum);
    if (!slot || slot.type === 'free' || slot.type === 'break' || !slot.subject) {
      return null;
    }
    return slot;
  };

  // Today's classes list
  const todayClasses = useMemo(() => {
    if (!timetable?.schedule || todayDayName === 'Sunday') return [];
    const daySchedule = timetable.schedule.find(
      s => s.day?.toLowerCase() === todayDayName.toLowerCase()
    );
    if (!daySchedule?.slots) return [];
    return daySchedule.slots
      .filter(s => s.subject && s.type !== 'free' && s.type !== 'break')
      .sort((a, b) => a.period - b.period);
  }, [timetable, todayDayName]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 gap-3">
        <div className="spinner" />
        <p className="text-dark-400 text-sm">Loading your class timetable...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary-500/20 to-indigo-500/20 border border-primary-500/30 flex items-center justify-center text-primary-400">
              <HiOutlineCalendar className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Class Timetable</h1>
              <p className="text-dark-400 text-xs">
                {timetable
                  ? `${timetable.course?.name || timetable.course?.code} • Semester ${timetable.semester?.number || user?.semester} (${timetable.academicYear})`
                  : 'Weekly schedule of lectures and practical lab sessions'}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Semester Selector if multiple available */}
          {availableTimetables.length > 1 && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-dark-400">Semester:</span>
              <select
                value={selectedSemesterId}
                onChange={(e) => setSelectedSemesterId(e.target.value)}
                className="form-input text-xs py-1.5"
              >
                {availableTimetables.map(tt => (
                  <option key={tt.semester?._id} value={tt.semester?._id}>
                    Sem {tt.semester?.number} ({tt.academicYear})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Student Info Tag */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-dark-900/80 border border-dark-800 text-xs">
            <span className="text-dark-400">Roll No:</span>
            <span className="font-mono font-bold text-white">{user?.rollNo || '—'}</span>
            <span className="text-dark-600">|</span>
            <span className="text-dark-400">Div:</span>
            <span className="badge badge-secondary py-0 text-[10px]">{user?.division || 'B'}</span>
          </div>

          <button
            onClick={() => window.print()}
            className="btn-secondary text-xs flex items-center gap-1.5"
            title="Print Schedule"
          >
            <HiOutlinePrinter className="w-4 h-4" />
            Print
          </button>
        </div>
      </div>

      {/* TODAY'S SCHEDULE HIGHLIGHT BAR */}
      {todayClasses.length > 0 && (
        <div className="glass-card p-4 border border-primary-500/20 bg-primary-950/10">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Today's Classes ({todayDayName})
            </span>
            <span className="text-[11px] text-dark-400">
              {todayClasses.length} {todayClasses.length === 1 ? 'lecture' : 'lectures'} scheduled today
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {todayClasses.map((slot, i) => (
              <div
                key={i}
                className="p-3 rounded-xl bg-dark-900/70 border border-dark-700/60 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className="badge badge-primary text-[10px] py-0 font-mono">
                      Period {slot.period}
                    </span>
                    <span
                      className={`badge text-[9px] uppercase py-0 ${
                        slot.type === 'lab' ? 'badge-success' : 'badge-info'
                      }`}
                    >
                      {slot.type}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-white line-clamp-1 mb-1">
                    {slot.subject?.name}
                  </h4>
                  <p className="text-[11px] text-dark-400 flex items-center gap-1">
                    <HiOutlineUser className="w-3 h-3 text-dark-500" />
                    <span>{slot.faculty?.user?.name || 'Faculty'}</span>
                  </p>
                </div>

                <div className="flex items-center justify-between text-[10px] text-dark-400 mt-2 pt-2 border-t border-dark-800/60">
                  <span className="flex items-center gap-1">
                    <HiOutlineClock className="w-3 h-3" />
                    {TIMESLOTS[slot.period - 1]}
                  </span>
                  <span className="flex items-center gap-1 text-primary-300">
                    <HiOutlineLocationMarker className="w-3 h-3" />
                    {slot.room?.name || 'Classroom'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FULL WEEKLY TIMETABLE GRID */}
      {!timetable ? (
        <div className="glass-card p-16 text-center text-dark-400">
          <HiOutlineCalendar className="w-12 h-12 mx-auto text-dark-600 mb-3" />
          <h3 className="text-white font-bold text-base">No Published Timetable Found</h3>
          <p className="text-xs text-dark-500 max-w-md mx-auto mt-1">
            The timetable for your semester has not been published by the academic department yet.
            Please check back soon.
          </p>
        </div>
      ) : (
        <div className="glass-card p-6 overflow-x-auto">
          <div className="min-w-[900px]">
            <div className="timetable-grid">
              {/* Header Row */}
              <div className="timetable-cell timetable-header font-bold">Day / Time</div>
              {TIMESLOTS.map(time => (
                <div key={time} className="timetable-cell timetable-header font-bold text-[11px]">
                  {time}
                </div>
              ))}

              {/* Days Rows */}
              {DAYS.map(day => (
                <React.Fragment key={day}>
                  <div
                    className={`timetable-cell timetable-header font-semibold ${
                      day.toLowerCase() === todayDayName.toLowerCase()
                        ? '!bg-primary-600/20 !text-primary-300 font-bold'
                        : ''
                    }`}
                  >
                    {day}
                    {day.toLowerCase() === todayDayName.toLowerCase() && (
                      <span className="block text-[9px] text-primary-400 uppercase tracking-widest mt-0.5">
                        Today
                      </span>
                    )}
                  </div>

                  {TIMESLOTS.map((time) => {
                    // Lunch Break Check at 12:00 - 01:00
                    if (time === '12:00 - 01:00') {
                      return (
                        <div key={time} className="timetable-cell break-cell">
                          <span className="text-dark-500 font-bold opacity-50 block rotate-[-45deg] tracking-widest mt-4">
                            BREAK
                          </span>
                        </div>
                      );
                    }

                    const slot = getSlot(day, time);

                    return (
                      <div
                        key={time}
                        className={`timetable-cell ${
                          slot ? (slot.type === 'lab' ? 'lab' : 'theory') : ''
                        }`}
                      >
                        {!slot ? (
                          <span className="text-dark-600 opacity-20">—</span>
                        ) : (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="flex flex-col gap-1 w-full"
                          >
                            <span
                              className="font-bold text-white text-[11px] leading-tight"
                              title={slot.subject?.code}
                            >
                              {slot.subject?.name}
                            </span>
                            <span className="text-primary-300 text-[10px] truncate">
                              {slot.faculty?.user?.name || 'Faculty'}
                            </span>
                            <span className="text-dark-400 text-[9px] bg-dark-800/60 rounded px-1 mt-0.5 inline-block w-fit mx-auto border border-dark-700/40">
                              {slot.room?.name || 'Room'}
                            </span>
                          </motion.div>
                        )}
                      </div>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentTimetable;
