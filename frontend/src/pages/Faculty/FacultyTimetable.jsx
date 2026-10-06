import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getFaculties, getFacultyTimetable } from '../../services/api';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import React from 'react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIMESLOTS = [
  '09:00 - 10:00', '10:00 - 11:00', '11:00 - 12:00', 
  '12:00 - 01:00', '01:00 - 02:00', '02:00 - 03:00', 
  '03:00 - 04:00', '04:00 - 05:00'
];

const FacultyTimetable = () => {
  const { user } = useAuth();
  const [timetableData, setTimetableData] = useState([]);
  const [facultyProfile, setFacultyProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFacultyData = async () => {
      try {
        const profileRes = await getFaculties({ user: user._id });
        if (profileRes.data.data && profileRes.data.data.length > 0) {
          const faculty = profileRes.data.data[0];
          setFacultyProfile(faculty);

          const timetableRes = await getFacultyTimetable(faculty._id);
          setTimetableData(timetableRes.data.data || []);
        } else {
          toast.error('Faculty profile not found');
        }
      } catch (error) {
        console.error('Failed to load faculty schedule:', error);
        toast.error('Failed to load schedule');
      } finally {
        setLoading(false);
      }
    };

    if (user?._id) {
      fetchFacultyData();
    }
  }, [user]);

  const getFacultySlot = (day, timeSlotStr) => {
    const slotIndex = TIMESLOTS.indexOf(timeSlotStr);
    if (slotIndex === -1) return null;
    const periodNum = slotIndex + 1;

    for (const tt of timetableData) {
      const daySchedule = tt.schedule.find(s => s.day.toLowerCase() === day.toLowerCase());
      if (daySchedule && daySchedule.slots) {
        const slot = daySchedule.slots.find(sl => sl.period === periodNum);
        if (slot && slot.faculty && (slot.faculty._id === facultyProfile?._id || slot.faculty === facultyProfile?._id) && slot.subject) {
          return {
            ...slot,
            courseCode: tt.course?.code,
            semesterNum: tt.semester?.number
          };
        }
      }
    }
    return null;
  };

  if (loading) {
    return <div className="flex justify-center p-20"><div className="spinner" /></div>;
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-white">My Timetable</h1>
        <p className="text-dark-400 text-sm">View your weekly class teaching schedule</p>
      </div>

      <div className="overflow-x-auto pb-4">
        <div className="min-w-[900px]">
          <div className="timetable-grid">
            <div className="timetable-cell timetable-header font-bold">Day / Time</div>
            {TIMESLOTS.map(time => (
              <div key={time} className="timetable-cell timetable-header font-bold text-[11px]">{time}</div>
            ))}

            {DAYS.map(day => (
              <React.Fragment key={day}>
                <div className="timetable-cell timetable-header font-semibold">{day}</div>
                
                {TIMESLOTS.map((time) => {
                  if (time === '12:00 - 01:00') {
                    return (
                      <div key={time} className="timetable-cell break-cell">
                        <span className="text-dark-500 font-bold opacity-50 block rotate-[-45deg] tracking-widest mt-4">
                          BREAK
                        </span>
                      </div>
                    );
                  }

                  const slot = getFacultySlot(day, time);
                  
                  return (
                    <div 
                      key={time} 
                      className={`timetable-cell ${slot ? (slot.type === 'lab' ? 'lab' : 'theory') : ''}`}
                    >
                      {!slot ? (
                        <span className="text-dark-600 opacity-20">—</span>
                      ) : (
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="flex flex-col gap-1 w-full"
                        >
                          <span className="font-bold text-white text-[11px] leading-tight" title={slot.subject?.name}>
                            {slot.subject?.name}
                          </span>
                          <span className="text-primary-300 text-[10px]">
                            {slot.courseCode} - Sem {slot.semesterNum}
                          </span>
                          <span className="text-dark-400 text-[9px] bg-dark-800/50 rounded px-1 mt-0.5 inline-block w-fit mx-auto">
                            {slot.room?.name || 'Lab'}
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
    </div>
  );
};

export default FacultyTimetable;
