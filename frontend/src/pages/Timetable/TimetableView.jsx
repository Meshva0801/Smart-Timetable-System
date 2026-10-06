import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { getTimetable } from '../../services/api';
import { HiOutlineArrowLeft, HiOutlinePrinter, HiOutlineDownload } from 'react-icons/hi';
import { toast } from 'react-toastify';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIMESLOTS = [
  '09:00 - 10:00', '10:00 - 11:00', '11:00 - 12:00', 
  '12:00 - 01:00', '01:00 - 02:00', '02:00 - 03:00', 
  '03:00 - 04:00', '04:00 - 05:00'
];

const TimetableView = () => {
  const { id } = useParams();
  const [timetable, setTimetable] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTimetable = async () => {
      try {
        const res = await getTimetable(id);
        setTimetable(res.data.data);
      } catch (error) {
        toast.error('Failed to load timetable details');
      } finally {
        setLoading(false);
      }
    };
    fetchTimetable();
  }, [id]);

  if (loading) {
    return <div className="flex justify-center p-20"><div className="spinner" /></div>;
  }

  if (!timetable) {
    return <div className="text-white text-center py-20">Timetable not found</div>;
  }

  // Helper to find slots
  const getSlot = (day, timeSlotStr) => {
    if (!timetable.schedule) return [];
    
    // Find the schedule for the current day (case-insensitive)
    const daySchedule = timetable.schedule.find(
      s => s.day.toLowerCase() === day.toLowerCase()
    );
    if (!daySchedule || !daySchedule.slots) return [];
    
    // Find period number from the time slot string index
    const slotIndex = TIMESLOTS.indexOf(timeSlotStr);
    if (slotIndex === -1) return [];
    const periodNum = slotIndex + 1;
    
    // Find slot for this period
    const slot = daySchedule.slots.find(sl => sl.period === periodNum);
    if (!slot || slot.type === 'free' || slot.type === 'break' || !slot.subject) return [];
    
    return [slot];
  };

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <Link to="/admin/timetable" className="inline-flex items-center gap-2 text-dark-400 hover:text-white text-sm mb-2">
            <HiOutlineArrowLeft className="w-4 h-4" /> Back to List
          </Link>
          <h1 className="text-2xl font-bold text-white">
            {timetable.course?.code} - Sem {timetable.semester?.number}
          </h1>
          <p className="text-dark-400 text-sm">
            {timetable.department?.name} | {timetable.academicYear} | 
            <span className={`ml-2 badge ${timetable.status === 'published' ? 'badge-success' : 'badge-warning'}`}>
              {timetable.status}
            </span>
          </p>
        </div>
        
        <div className="flex gap-3">
          <button className="btn-secondary" onClick={() => window.print()}>
            <HiOutlinePrinter className="w-4 h-4" /> Print
          </button>
          <button className="btn-primary">
            <HiOutlineDownload className="w-4 h-4" /> Export PDF
          </button>
        </div>
      </div>

      {timetable.conflicts?.length > 0 && (
        <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20">
          <h3 className="text-red-400 font-bold mb-2">⚠️ Conflicts Detected ({timetable.conflicts.length})</h3>
          <ul className="text-sm text-red-300 list-disc list-inside space-y-1">
            {timetable.conflicts.map((conflict, i) => (
              <li key={i}>{conflict.message || JSON.stringify(conflict)}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Main Grid */}
      <div className="overflow-x-auto pb-4">
        <div className="min-w-[900px]">
          <div className="timetable-grid">
            {/* Header Row */}
            <div className="timetable-cell timetable-header">Day / Time</div>
            {TIMESLOTS.map(time => (
              <div key={time} className="timetable-cell timetable-header">{time}</div>
            ))}

            {/* Days Rows */}
            {DAYS.map(day => (
              <React.Fragment key={day}>
                <div className="timetable-cell timetable-header">{day}</div>
                
                {TIMESLOTS.map((time, index) => {
                  // Lunch Break Check (e.g., 12:00 - 01:00 or 01:00 - 02:00 depending on rules)
                  // In our engine we set it to 12:00 or 13:00. Let's hardcode 12:00-01:00 as break visually
                  if (time === '12:00 - 01:00') {
                    return (
                      <div key={time} className="timetable-cell break-cell">
                        <span className="text-dark-500 font-bold opacity-50 block rotate-[-45deg] tracking-widest mt-4">
                          BREAK
                        </span>
                      </div>
                    );
                  }

                  const slots = getSlot(day, time);
                  
                  return (
                    <div key={time} className={`timetable-cell ${slots.length > 0 ? (slots[0].subject?.type === 'lab' ? 'lab' : 'theory') : ''}`}>
                      {slots.length === 0 ? (
                        <span className="text-dark-600 opacity-20">—</span>
                      ) : (
                        slots.map((slot, i) => (
                          <motion.div 
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            key={i} 
                            className={`flex flex-col gap-1 w-full ${i > 0 ? 'mt-2 pt-2 border-t border-dark-600/30' : ''}`}
                          >
                            <span className="font-bold text-white text-[11px] leading-tight" title={slot.subject?.code}>
                              {slot.subject?.name}
                            </span>
                            <span className="text-primary-300 text-[10px]">
                              {slot.faculty?.user?.name}
                            </span>
                            <span className="text-dark-400 text-[9px] bg-dark-800/50 rounded px-1 mt-0.5 inline-block w-fit mx-auto">
                              {slot.room?.name}
                            </span>
                          </motion.div>
                        ))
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

// Need React for Fragment
import React from 'react';

export default TimetableView;
