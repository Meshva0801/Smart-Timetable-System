import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getFaculties, getFacultyTimetable, getNotifications } from '../../services/api';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { HiOutlineClock, HiOutlineCalendar, HiOutlineBell, HiOutlineBookOpen, HiOutlineUserGroup } from 'react-icons/hi';
import React from 'react';

const TIMESLOTS = [
  { label: '09:00 - 10:00', period: 1 },
  { label: '10:00 - 11:00', period: 2 },
  { label: '11:00 - 12:00', period: 3 },
  { label: '12:00 - 01:00', period: 'BREAK' },
  { label: '01:00 - 02:00', period: 5 },
  { label: '02:00 - 03:00', period: 6 },
  { label: '03:00 - 04:00', period: 7 },
  { label: '04:00 - 05:00', period: 8 }
];

const FacultyNotifications = () => {
  const { user } = useAuth();
  const [time, setTime] = useState(new Date());
  const [timetableData, setTimetableData] = useState([]);
  const [facultyProfile, setFacultyProfile] = useState(null);
  const [systemNotifications, setSystemNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  // 1. Digital Clock effect
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // 2. Fetch schedule and notification data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const profileRes = await getFaculties({ user: user._id });
        if (profileRes.data.data && profileRes.data.data.length > 0) {
          const faculty = profileRes.data.data[0];
          setFacultyProfile(faculty);

          const timetableRes = await getFacultyTimetable(faculty._id);
          setTimetableData(timetableRes.data.data || []);
        }

        const notifRes = await getNotifications();
        setSystemNotifications(notifRes.data.data || []);
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (user?._id) {
      fetchData();
    }
  }, [user]);

  // Helper to determine the current period index (1-based)
  const getCurrentPeriodInfo = () => {
    const hours = time.getHours();
    const mins = time.getMinutes();
    const minutesSinceMidnight = hours * 60 + mins;

    // 09:00 = 540, 10:00 = 600, 11:00 = 660, 12:00 = 720, 13:00 = 780, 14:00 = 840, 15:00 = 900, 16:00 = 960, 17:00 = 1020
    if (minutesSinceMidnight >= 540 && minutesSinceMidnight < 600) return { period: 1, label: '09:00 - 10:00' };
    if (minutesSinceMidnight >= 600 && minutesSinceMidnight < 660) return { period: 2, label: '10:00 - 11:00' };
    if (minutesSinceMidnight >= 660 && minutesSinceMidnight < 720) return { period: 3, label: '11:00 - 12:00' };
    if (minutesSinceMidnight >= 720 && minutesSinceMidnight < 780) return { period: 'BREAK', label: '12:00 - 01:00' };
    if (minutesSinceMidnight >= 780 && minutesSinceMidnight < 840) return { period: 5, label: '01:00 - 02:00' };
    if (minutesSinceMidnight >= 840 && minutesSinceMidnight < 900) return { period: 6, label: '02:00 - 03:00' };
    if (minutesSinceMidnight >= 900 && minutesSinceMidnight < 960) return { period: 7, label: '03:00 - 04:00' };
    if (minutesSinceMidnight >= 960 && minutesSinceMidnight < 1020) return { period: 8, label: '04:00 - 05:00' };
    return { period: 'OFF_HOURS', label: 'Off Hours' };
  };

  const currentPeriod = getCurrentPeriodInfo();
  const dayName = time.toLocaleDateString('en-US', { weekday: 'long' });

  // Get all slots for today
  const getTodaySchedule = () => {
    const today = dayName.toLowerCase();
    const todaySlots = [];

    for (const timeSlot of TIMESLOTS) {
      if (timeSlot.period === 'BREAK') {
        todaySlots.push({
          period: 'BREAK',
          label: '12:00 - 01:00',
          isBreak: true
        });
        continue;
      }

      // Check all timetables for this period today
      let matchedSlot = null;
      for (const tt of timetableData) {
        const daySchedule = tt.schedule.find(s => s.day.toLowerCase() === today);
        if (daySchedule && daySchedule.slots) {
          const slot = daySchedule.slots.find(sl => sl.period === timeSlot.period);
          if (slot && slot.faculty && (slot.faculty._id === facultyProfile?._id || slot.faculty === facultyProfile?._id) && slot.subject) {
            matchedSlot = {
              period: timeSlot.period,
              label: timeSlot.label,
              subjectName: slot.subject.name,
              subjectCode: slot.subject.code,
              courseCode: tt.course?.code,
              semesterNum: tt.semester?.number,
              roomName: slot.room?.name || 'Lab',
              isBreak: false
            };
            break;
          }
        }
      }

      if (matchedSlot) {
        todaySlots.push(matchedSlot);
      } else {
        todaySlots.push({
          period: timeSlot.period,
          label: timeSlot.label,
          isEmpty: true,
          isBreak: false
        });
      }
    }
    return todaySlots;
  };

  const todaySchedule = getTodaySchedule();
  const activeClass = todaySchedule.find(s => s.period === currentPeriod.period && !s.isEmpty && !s.isBreak);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header Widget */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Real-time Clock Card */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-2 glass-card p-6 flex flex-col justify-between relative overflow-hidden bg-gradient-to-br from-primary-950/40 to-dark-950 border-primary-500/10"
        >
          <div className="absolute right-0 top-0 w-32 h-32 bg-primary-600/10 rounded-full blur-3xl pointer-events-none" />
          <div className="flex justify-between items-start">
            <div>
              <span className="text-xs text-primary-400 font-bold tracking-wider uppercase">Live System Time</span>
              <h2 className="text-xl font-bold text-white mt-1">{dayName}</h2>
              <p className="text-sm text-dark-400">{time.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
            </div>
            <HiOutlineClock className="w-10 h-10 text-primary-400 opacity-80" />
          </div>

          <div className="mt-6">
            <span className="text-4xl font-extrabold text-white tracking-widest font-mono">
              {time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          </div>
        </motion.div>

        {/* Current Status Widget */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-6 flex flex-col justify-between bg-gradient-to-br from-emerald-950/30 to-dark-950 border-emerald-500/10"
        >
          <div className="flex justify-between items-start">
            <div>
              <span className="text-xs text-emerald-400 font-bold tracking-wider uppercase">Current Status</span>
              <h2 className="text-lg font-bold text-white mt-1">
                {currentPeriod.period === 'OFF_HOURS' ? 'Off Duty' : currentPeriod.period === 'BREAK' ? 'Lunch Break' : `Period ${currentPeriod.period}`}
              </h2>
              <p className="text-xs text-dark-400">{currentPeriod.label}</p>
            </div>
            <HiOutlineCalendar className="w-10 h-10 text-emerald-400 opacity-80" />
          </div>

          <div className="mt-4 pt-4 border-t border-dark-800/50">
            {activeClass ? (
              <div className="space-y-1">
                <p className="text-xs text-emerald-400 font-semibold">Teaching Now:</p>
                <p className="text-sm font-bold text-white truncate">{activeClass.subjectName}</p>
                <p className="text-xs text-dark-300">{activeClass.courseCode} - Sem {activeClass.semesterNum} | {activeClass.roomName}</p>
              </div>
            ) : (
              <p className="text-sm text-dark-400">No scheduled lecture at this time slot.</p>
            )}
          </div>
        </motion.div>
      </div>

      {/* Main Grid: Today's Schedule & Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Schedule List */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <HiOutlineBookOpen className="text-primary-400" /> Today's Lecture Schedule
          </h2>

          <div className="space-y-3">
            {todaySchedule.map((slot) => {
              const isActive = slot.period === currentPeriod.period;
              
              if (slot.isBreak) {
                return (
                  <div key={slot.period} className="flex items-center gap-4 p-4 rounded-xl bg-dark-900/40 border border-dark-800/60 justify-center">
                    <span className="text-xs font-bold text-dark-500 tracking-widest uppercase">12:00 - 01:00 LUNCH BREAK</span>
                  </div>
                );
              }

              if (slot.isEmpty) {
                return (
                  <div 
                    key={slot.period} 
                    className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                      isActive 
                        ? 'bg-primary-950/20 border-primary-500/20' 
                        : 'bg-dark-900/20 border-dark-800/40 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-dark-800 flex items-center justify-center text-xs font-bold text-dark-400">
                        P{slot.period}
                      </div>
                      <div>
                        <p className="text-xs text-dark-500">{slot.label}</p>
                        <p className="text-sm text-dark-400 font-medium">Free Period</p>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div 
                  key={slot.period} 
                  className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                    isActive 
                      ? 'bg-gradient-to-r from-primary-900/30 to-primary-950/30 border-primary-500/30 shadow-lg shadow-primary-950/10' 
                      : 'bg-dark-900/50 border-dark-800/60'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-bold ${
                      isActive ? 'bg-primary-600 text-white' : 'bg-dark-800 text-primary-400'
                    }`}>
                      P{slot.period}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-xs text-dark-400 font-medium">{slot.label}</p>
                        {isActive && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />}
                      </div>
                      <p className="text-sm font-bold text-white truncate">{slot.subjectName}</p>
                      <p className="text-xs text-dark-400 truncate">
                        {slot.courseCode} - Sem {slot.semesterNum}
                      </p>
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0">
                    <span className="badge badge-secondary text-[10px]">{slot.roomName}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Announcements / Notifications Column */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <HiOutlineBell className="text-amber-400" /> Notifications & Alerts
          </h2>

          <div className="glass-card p-4 space-y-4 max-h-[500px] overflow-y-auto">
            {systemNotifications.length === 0 ? (
              <div className="text-center py-10 text-dark-500 text-sm">
                <HiOutlineBell className="w-8 h-8 mx-auto text-dark-600 mb-2" />
                No new notifications
              </div>
            ) : (
              systemNotifications.map((notif) => (
                <div key={notif._id} className="p-3 rounded-lg bg-dark-900/50 border border-dark-800/50 space-y-1">
                  <div className="flex justify-between items-start gap-2">
                    <h4 className="text-xs font-bold text-white truncate">{notif.title}</h4>
                    <span className="text-[9px] text-dark-500 whitespace-nowrap">
                      {new Date(notif.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-xs text-dark-400">{notif.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FacultyNotifications;
