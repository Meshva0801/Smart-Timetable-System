import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  getTimetable,
  updateTimetableSlot,
  publishTimetable,
  getSubjects,
  getFaculties,
  getClassrooms,
  getLaboratories,
  exportReport
} from '../../services/api';
import {
  HiOutlineArrowLeft,
  HiOutlinePrinter,
  HiOutlineDownload,
  HiOutlinePencilAlt,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlinePlus,
  HiOutlineCheck,
  HiOutlineX,
  HiOutlineClock,
  HiOutlineLocationMarker,
  HiOutlineUser,
  HiOutlineBookOpen,
  HiOutlineCheckCircle,
  HiOutlineExclamationCircle
} from 'react-icons/hi';
import { toast } from 'react-toastify';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIMESLOTS = [
  '09:00 - 10:00', '10:00 - 11:00', '11:00 - 12:00',
  '12:00 - 01:00', '01:00 - 02:00', '02:00 - 03:00',
  '03:00 - 04:00', '04:00 - 05:00'
];

const TimetableView = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();

  // Mode & timetable state
  const [timetable, setTimetable] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditMode, setIsEditMode] = useState(searchParams.get('edit') === 'true');
  const [savingSlot, setSavingSlot] = useState(false);
  const [publishing, setPublishing] = useState(false);

  // Entities for editing
  const [subjects, setSubjects] = useState([]);
  const [faculties, setFaculties] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [laboratories, setLaboratories] = useState([]);

  // Slot Editor Modal State
  const [slotModal, setSlotModal] = useState({
    isOpen: false,
    day: '',
    period: 1,
    time: '',
    actionType: 'assign', // 'assign' | 'break' | 'clear'
    subjectId: '',
    type: 'theory',
    facultyId: '',
    roomId: '',
    roomModel: 'Classroom'
  });

  // Fetch timetable and auxiliary entities
  const fetchTimetableDetails = async () => {
    try {
      setLoading(true);
      const res = await getTimetable(id);
      const tt = res.data.data;
      setTimetable(tt);

      // Load subjects, faculty, and rooms in parallel
      const semId = tt.semester?._id || tt.semester;
      const courseId = tt.course?._id || tt.course;

      const [subRes, facRes, classRes, labRes] = await Promise.all([
        getSubjects({ semester: semId, course: courseId }).catch(() => ({ data: { data: [] } })),
        getFaculties().catch(() => ({ data: { data: [] } })),
        getClassrooms().catch(() => ({ data: { data: [] } })),
        getLaboratories().catch(() => ({ data: { data: [] } }))
      ]);

      setSubjects(subRes.data.data || []);
      setFaculties(facRes.data.data || []);
      setClassrooms(classRes.data.data || []);
      setLaboratories(labRes.data.data || []);
    } catch (error) {
      console.error('Failed to load timetable details:', error);
      toast.error('Failed to load timetable details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimetableDetails();
  }, [id]);

  // Helper to find slots for a given day and time slot
  const getSlot = (day, timeSlotStr) => {
    if (!timetable?.schedule) return null;

    const daySchedule = timetable.schedule.find(
      s => s.day.toLowerCase() === day.toLowerCase()
    );
    if (!daySchedule || !daySchedule.slots) return null;

    const slotIndex = TIMESLOTS.indexOf(timeSlotStr);
    if (slotIndex === -1) return null;
    const periodNum = slotIndex + 1;

    const slot = daySchedule.slots.find(sl => sl.period === periodNum);
    return slot || null;
  };

  // Open slot editor
  const handleOpenSlotEditor = (day, timeSlotStr) => {
    const slotIndex = TIMESLOTS.indexOf(timeSlotStr);
    const periodNum = slotIndex + 1;
    const existing = getSlot(day, timeSlotStr);

    const isBreak = existing?.type === 'break' || timeSlotStr === '12:00 - 01:00' && !existing?.subject;

    setSlotModal({
      isOpen: true,
      day,
      period: periodNum,
      time: timeSlotStr,
      actionType: isBreak ? 'break' : existing?.subject ? 'assign' : 'assign',
      subjectId: existing?.subject?._id || '',
      type: existing?.type === 'lab' ? 'lab' : 'theory',
      facultyId: existing?.faculty?._id || '',
      roomId: existing?.room?._id || '',
      roomModel: existing?.roomModel || (existing?.type === 'lab' ? 'Laboratory' : 'Classroom')
    });
  };

  // Handle subject change inside modal (auto-select default type and faculty)
  const handleSubjectChange = (selectedSubId) => {
    const selectedSub = subjects.find(s => s._id === selectedSubId);
    if (!selectedSub) {
      setSlotModal(prev => ({ ...prev, subjectId: selectedSubId }));
      return;
    }

    const subType = selectedSub.type === 'lab' ? 'lab' : 'theory';
    const subFacultyId = selectedSub.faculty?._id || selectedSub.faculty || '';

    setSlotModal(prev => ({
      ...prev,
      subjectId: selectedSubId,
      type: subType,
      facultyId: subFacultyId || prev.facultyId,
      roomModel: subType === 'lab' ? 'Laboratory' : 'Classroom'
    }));
  };

  // Quick remove subject directly from grid
  const handleQuickRemove = async (day, periodNum, e) => {
    if (e) e.stopPropagation();

    if (!window.confirm(`Are you sure you want to remove the subject from ${day} Period ${periodNum}?`)) {
      return;
    }

    try {
      const res = await updateTimetableSlot(timetable._id, {
        day: day.toLowerCase(),
        period: periodNum,
        action: 'clear'
      });
      setTimetable(res.data.data);
      toast.success(`Subject removed from ${day} Period ${periodNum}`);
    } catch (error) {
      console.error('Failed to remove subject:', error);
      toast.error(error.response?.data?.message || 'Failed to remove subject');
    }
  };

  // Save slot changes from modal
  const handleSaveSlot = async (e) => {
    e.preventDefault();
    setSavingSlot(true);

    try {
      const { day, period, actionType, subjectId, type, facultyId, roomId, roomModel } = slotModal;

      const payload = {
        day: day.toLowerCase(),
        period,
        action: actionType,
        subject: actionType === 'assign' ? subjectId : null,
        faculty: actionType === 'assign' ? facultyId : null,
        room: actionType === 'assign' ? roomId : null,
        roomModel: type === 'lab' ? 'Laboratory' : 'Classroom',
        type: actionType === 'break' ? 'break' : actionType === 'clear' ? 'free' : type
      };

      const res = await updateTimetableSlot(timetable._id, payload);
      setTimetable(res.data.data);
      setSlotModal(prev => ({ ...prev, isOpen: false }));
      toast.success(res.data.message || 'Timetable slot updated successfully!');
    } catch (error) {
      console.error('Failed to update slot:', error);
      toast.error(error.response?.data?.message || 'Failed to update slot');
    } finally {
      setSavingSlot(false);
    }
  };

  // Quick publish
  const handlePublish = async () => {
    if (!window.confirm('Publish this timetable for faculty and students to see?')) return;
    setPublishing(true);
    try {
      const res = await publishTimetable(timetable._id);
      setTimetable(res.data.data || { ...timetable, status: 'published' });
      toast.success('Timetable published successfully!');
    } catch (error) {
      toast.error('Failed to publish timetable');
    } finally {
      setPublishing(false);
    }
  };

  // Export PDF trigger
  const handleExportPDF = async () => {
    try {
      const toastId = toast.loading('Generating timetable PDF...');
      const res = await exportReport({ type: 'timetable', format: 'pdf' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `timetable_${timetable.course?.code || 'course'}_sem${timetable.semester?.number || 1}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(url), 2000);
      toast.update(toastId, { render: 'PDF downloaded successfully!', type: 'success', isLoading: false, autoClose: 3000 });
    } catch (error) {
      toast.error('Failed to export PDF');
    }
  };

  // Real-time conflict warning inside modal
  const conflictWarning = useMemo(() => {
    if (!slotModal.isOpen || slotModal.actionType !== 'assign' || !slotModal.facultyId || !timetable?.schedule) {
      return null;
    }

    const normDay = slotModal.day.toLowerCase();
    const daySched = timetable.schedule.find(s => s.day.toLowerCase() === normDay);
    if (!daySched?.slots) return null;

    // Check if same faculty is assigned to another period on this day
    const otherSlot = daySched.slots.find(
      s => s.period !== slotModal.period &&
           s.faculty &&
           (s.faculty._id === slotModal.facultyId || s.faculty === slotModal.facultyId)
    );

    if (otherSlot && otherSlot.subject) {
      return `Faculty is already scheduled on ${slotModal.day} in Period ${otherSlot.period} (${otherSlot.subject.name || otherSlot.subject.code || 'Class'})`;
    }

    return null;
  }, [slotModal, timetable]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-24 gap-3">
        <div className="spinner" />
        <p className="text-xs text-dark-400">Loading timetable schedule...</p>
      </div>
    );
  }

  if (!timetable) {
    return (
      <div className="text-center py-20">
        <h2 className="text-white text-lg font-bold">Timetable Not Found</h2>
        <Link to="/admin/timetable" className="btn-secondary mt-4 inline-flex items-center gap-2 text-xs">
          <HiOutlineArrowLeft className="w-4 h-4" /> Back to Timetables
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Action Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <Link
            to="/admin/timetable"
            className="inline-flex items-center gap-1.5 text-dark-400 hover:text-white text-xs mb-2 transition-colors"
          >
            <HiOutlineArrowLeft className="w-4 h-4" /> Back to Timetables
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-white tracking-tight">
              {timetable.course?.code || timetable.course?.name} — Sem {timetable.semester?.number}
            </h1>
            <span
              className={`badge text-xs uppercase font-semibold ${
                timetable.status === 'published' ? 'badge-success' : 'badge-warning'
              }`}
            >
              {timetable.status}
            </span>
          </div>
          <p className="text-dark-400 text-xs mt-1">
            {timetable.department?.name} • Academic Year: <strong className="text-dark-200">{timetable.academicYear}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Edit Mode Toggle */}
          <button
            onClick={() => setIsEditMode(prev => !prev)}
            className={`py-2 px-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 border transition-all ${
              isEditMode
                ? 'bg-amber-500 text-dark-950 border-amber-400 shadow-lg shadow-amber-500/20 font-bold'
                : 'bg-dark-800/80 hover:bg-dark-700 text-dark-200 border-dark-700/80'
            }`}
            title="Toggle Manual Schedule Editor"
          >
            <HiOutlinePencilAlt className="w-4 h-4" />
            {isEditMode ? 'Exit Edit Mode' : 'Edit Timetable'}
          </button>

          {timetable.status === 'draft' && (
            <button
              onClick={handlePublish}
              disabled={publishing}
              className="py-2 px-3.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              title="Publish schedule for students and faculty"
            >
              <HiOutlineCheck className="w-4 h-4" />
              {publishing ? 'Publishing...' : 'Publish'}
            </button>
          )}

          <button
            className="btn-secondary text-xs flex items-center gap-1.5"
            onClick={() => window.print()}
            title="Print Schedule"
          >
            <HiOutlinePrinter className="w-4 h-4" /> Print
          </button>

          <button
            onClick={handleExportPDF}
            className="btn-primary text-xs flex items-center gap-1.5 shadow-md shadow-primary-600/20"
            title="Download PDF Document"
          >
            <HiOutlineDownload className="w-4 h-4" /> Export PDF
          </button>
        </div>
      </div>

      {/* Edit Mode Status Banner */}
      {isEditMode && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3.5 rounded-xl bg-gradient-to-r from-amber-500/15 via-primary-500/15 to-purple-500/15 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
        >
          <div className="flex items-center gap-2 text-amber-200">
            <HiOutlinePencil className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <span className="font-bold text-amber-300">Manual Schedule Editing Active: </span>
              Click any slot to <strong>add or replace</strong> subjects, or use the <strong>red trash icon</strong> to remove subjects. Changes update the live schedule immediately.
            </div>
          </div>
          <button
            onClick={() => setIsEditMode(false)}
            className="py-1 px-2.5 rounded-lg bg-dark-900/80 hover:bg-dark-900 text-dark-300 hover:text-white border border-dark-700 text-[11px] self-start sm:self-auto shrink-0"
          >
            Done Editing
          </button>
        </motion.div>
      )}

      {/* Conflicts Alert */}
      {timetable.conflicts?.length > 0 && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/25">
          <div className="flex items-center gap-2 mb-2">
            <HiOutlineExclamationCircle className="w-5 h-5 text-rose-400" />
            <h3 className="text-rose-300 font-bold text-xs uppercase tracking-wider">
              Scheduling Conflicts Detected ({timetable.conflicts.length})
            </h3>
          </div>
          <ul className="text-xs text-rose-300/90 list-disc list-inside space-y-1">
            {timetable.conflicts.map((conflict, i) => (
              <li key={i}>{conflict.description || conflict.message || JSON.stringify(conflict)}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Main Timetable Weekly Grid */}
      <div className="glass-card p-6 overflow-x-auto">
        <div className="min-w-[1020px]">
          <div className="timetable-grid">
            {/* Header Row */}
            <div className="timetable-cell timetable-header font-bold text-xs !bg-dark-800">
              Day / Time
            </div>
            {TIMESLOTS.map((time, idx) => (
              <div key={time} className="timetable-cell timetable-header !bg-dark-800">
                <span className="font-bold text-[11px] text-white">Period {idx + 1}</span>
                <span className="text-[10px] text-dark-400 block mt-0.5">{time}</span>
              </div>
            ))}

            {/* Days Rows */}
            {DAYS.map(day => (
              <React.Fragment key={day}>
                {/* Day Header Column */}
                <div className="timetable-cell timetable-header font-bold text-white text-xs !bg-dark-800/90 flex flex-col justify-center">
                  <span>{day}</span>
                </div>

                {/* 8 Period Columns */}
                {TIMESLOTS.map((time, index) => {
                  const periodNum = index + 1;
                  const slot = getSlot(day, time);
                  const hasSubject = slot && slot.subject && slot.type !== 'free' && slot.type !== 'break';
                  const isBreak = slot?.type === 'break' || (!hasSubject && time === '12:00 - 01:00');

                  if (isBreak && !isEditMode) {
                    return (
                      <div key={time} className="timetable-cell break-cell flex items-center justify-center">
                        <span className="text-amber-400/50 font-bold tracking-widest text-[11px] rotate-[-25deg]">
                          BREAK
                        </span>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={time}
                      onClick={() => isEditMode && handleOpenSlotEditor(day, time)}
                      className={`timetable-cell group relative transition-all min-h-[92px] p-2 flex flex-col justify-between ${
                        hasSubject
                          ? slot.subject?.type === 'lab' || slot.type === 'lab'
                            ? '!bg-emerald-950/20 border-l-4 border-emerald-500 hover:border-emerald-400'
                            : '!bg-primary-950/25 border-l-4 border-primary-500 hover:border-primary-400'
                          : isBreak
                          ? '!bg-amber-950/15 border border-dashed border-amber-600/30'
                          : '!bg-dark-900/60 hover:!bg-dark-800/70'
                      } ${
                        isEditMode
                          ? 'cursor-pointer hover:ring-2 hover:ring-primary-500/40 hover:scale-[1.01]'
                          : ''
                      }`}
                    >
                      {/* Interactive Controls Overlay for Edit Mode */}
                      {isEditMode && (
                        <div className="absolute top-1.5 right-1.5 z-10 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenSlotEditor(day, time);
                            }}
                            className="w-6 h-6 rounded-md bg-dark-700 hover:bg-primary-600 text-dark-200 hover:text-white flex items-center justify-center transition-colors shadow"
                            title="Edit / Replace Subject"
                          >
                            <HiOutlinePencil className="w-3.5 h-3.5" />
                          </button>
                          {hasSubject && (
                            <button
                              type="button"
                              onClick={(e) => handleQuickRemove(day, periodNum, e)}
                              className="w-6 h-6 rounded-md bg-dark-700 hover:bg-rose-600 text-rose-400 hover:text-white flex items-center justify-center transition-colors shadow"
                              title="Remove Subject Immediately"
                            >
                              <HiOutlineTrash className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}

                      {/* Cell Content */}
                      {hasSubject ? (
                        <div className="flex flex-col gap-1 w-full text-left">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-[9px] font-bold px-1 py-0.5 rounded bg-dark-800/80 text-primary-300">
                              {slot.subject?.code || 'SUB'}
                            </span>
                            <span
                              className={`text-[8.5px] font-bold uppercase px-1 rounded ${
                                slot.type === 'lab' || slot.subject?.type === 'lab'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-primary-500/20 text-primary-300'
                              }`}
                            >
                              {slot.type === 'lab' || slot.subject?.type === 'lab' ? 'LAB' : 'THEORY'}
                            </span>
                          </div>

                          <span
                            className="font-bold text-white text-[11px] leading-snug line-clamp-2 mt-0.5"
                            title={slot.subject?.name}
                          >
                            {slot.subject?.name}
                          </span>

                          <div className="mt-auto pt-1 space-y-0.5 text-[10px]">
                            <div className="flex items-center gap-1 text-dark-300 truncate" title={slot.faculty?.user?.name}>
                              <HiOutlineUser className="w-3 h-3 text-primary-400 shrink-0" />
                              <span className="truncate">{slot.faculty?.user?.name || 'Faculty'}</span>
                            </div>
                            <div className="flex items-center gap-1 text-dark-400 text-[9px] truncate" title={slot.room?.name}>
                              <HiOutlineLocationMarker className="w-3 h-3 text-emerald-400 shrink-0" />
                              <span className="truncate">{slot.room?.name || 'TBD'}</span>
                            </div>
                          </div>
                        </div>
                      ) : isBreak ? (
                        <div className="flex flex-col items-center justify-center h-full text-center py-2">
                          <span className="text-amber-400/80 font-bold text-[10px] tracking-wider uppercase">
                            Break
                          </span>
                          {isEditMode && (
                            <span className="text-[9px] text-dark-500 mt-1 block">Click to assign</span>
                          )}
                        </div>
                      ) : isEditMode ? (
                        <div className="flex flex-col items-center justify-center h-full text-center py-3 border border-dashed border-dark-700/80 rounded-lg group-hover:border-primary-500/50 transition-colors">
                          <HiOutlinePlus className="w-4 h-4 text-dark-500 group-hover:text-primary-400 mb-0.5 transition-colors" />
                          <span className="text-[10px] font-medium text-dark-400 group-hover:text-primary-300 transition-colors">
                            + Add Subject
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-full text-dark-600 text-xs">
                          —
                        </div>
                      )}
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* EDIT TIMETABLE SLOT MODAL */}
      <AnimatePresence>
        {slotModal.isOpen && (
          <div className="modal-overlay z-50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="modal-content !max-w-lg"
            >
              <div className="flex justify-between items-start mb-4 pb-3 border-b border-dark-800">
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <HiOutlineBookOpen className="w-5 h-5 text-primary-400" />
                    Edit Timetable Slot
                  </h2>
                  <p className="text-xs text-dark-400 mt-0.5">
                    {slotModal.day} • Period {slotModal.period} ({slotModal.time})
                  </p>
                </div>
                <button
                  onClick={() => setSlotModal(prev => ({ ...prev, isOpen: false }))}
                  className="p-1 rounded-lg text-dark-400 hover:text-white hover:bg-dark-800 transition-colors"
                >
                  <HiOutlineX className="w-5 h-5" />
                </button>
              </div>

              {/* Slot Mode Tabs */}
              <div className="grid grid-cols-3 gap-2 mb-4">
                <button
                  type="button"
                  onClick={() => setSlotModal(prev => ({ ...prev, actionType: 'assign' }))}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-all text-center ${
                    slotModal.actionType === 'assign'
                      ? 'bg-primary-600 text-white border-primary-500 shadow-md shadow-primary-600/30'
                      : 'bg-dark-800/40 text-dark-300 border-dark-700/60 hover:text-white'
                  }`}
                >
                  Assign Subject
                </button>
                <button
                  type="button"
                  onClick={() => setSlotModal(prev => ({ ...prev, actionType: 'break' }))}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-all text-center ${
                    slotModal.actionType === 'break'
                      ? 'bg-amber-600 text-white border-amber-500 shadow-md shadow-amber-600/30'
                      : 'bg-dark-800/40 text-dark-300 border-dark-700/60 hover:text-white'
                  }`}
                >
                  Set as Break
                </button>
                <button
                  type="button"
                  onClick={() => setSlotModal(prev => ({ ...prev, actionType: 'clear' }))}
                  className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-all text-center ${
                    slotModal.actionType === 'clear'
                      ? 'bg-rose-600 text-white border-rose-500 shadow-md shadow-rose-600/30'
                      : 'bg-dark-800/40 text-dark-300 border-dark-700/60 hover:text-white'
                  }`}
                >
                  Clear Slot
                </button>
              </div>

              {/* Slot Form */}
              <form onSubmit={handleSaveSlot} className="space-y-4">
                {slotModal.actionType === 'assign' ? (
                  <>
                    {/* Subject Selector */}
                    <div>
                      <label className="form-label text-xs">
                        Subject <span className="text-rose-400">*</span>
                      </label>
                      <select
                        className="form-input text-xs"
                        value={slotModal.subjectId}
                        onChange={(e) => handleSubjectChange(e.target.value)}
                        required
                      >
                        <option value="">-- Choose Subject --</option>
                        {subjects.map(s => (
                          <option key={s._id} value={s._id}>
                            {s.code} — {s.name} ({s.type?.toUpperCase() || 'THEORY'})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Type Selector (Theory / Lab) */}
                    <div>
                      <label className="form-label text-xs">Session Format</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setSlotModal(prev => ({ ...prev, type: 'theory', roomModel: 'Classroom' }))}
                          className={`py-1.5 px-3 rounded-lg text-xs font-semibold border transition-all flex items-center justify-center gap-1.5 ${
                            slotModal.type === 'theory'
                              ? 'bg-primary-600/30 text-primary-300 border-primary-500 font-bold'
                              : 'bg-dark-800/50 text-dark-400 border-dark-700'
                          }`}
                        >
                          Theory (Lecture)
                        </button>
                        <button
                          type="button"
                          onClick={() => setSlotModal(prev => ({ ...prev, type: 'lab', roomModel: 'Laboratory' }))}
                          className={`py-1.5 px-3 rounded-lg text-xs font-semibold border transition-all flex items-center justify-center gap-1.5 ${
                            slotModal.type === 'lab'
                              ? 'bg-emerald-600/30 text-emerald-300 border-emerald-500 font-bold'
                              : 'bg-dark-800/50 text-dark-400 border-dark-700'
                          }`}
                        >
                          Laboratory (Practical)
                        </button>
                      </div>
                    </div>

                    {/* Faculty Selector */}
                    <div>
                      <label className="form-label text-xs">Assigned Faculty Member</label>
                      <select
                        className="form-input text-xs"
                        value={slotModal.facultyId}
                        onChange={(e) => setSlotModal(prev => ({ ...prev, facultyId: e.target.value }))}
                      >
                        <option value="">-- No Specific Faculty --</option>
                        {faculties.map(f => (
                          <option key={f._id} value={f._id}>
                            {f.user?.name || 'Faculty'} ({f.designation || 'Faculty'} - {f.department?.code || 'Dept'})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Room / Facility Selector */}
                    <div>
                      <label className="form-label text-xs">
                        Classroom / Laboratory Location
                      </label>
                      <select
                        className="form-input text-xs"
                        value={slotModal.roomId}
                        onChange={(e) => setSlotModal(prev => ({ ...prev, roomId: e.target.value }))}
                      >
                        <option value="">-- No Specific Room / TBD --</option>
                        <optgroup label="Classrooms">
                          {classrooms.map(c => (
                            <option key={c._id} value={c._id}>
                              {c.name} ({c.building || 'Campus'} - Cap: {c.capacity})
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Laboratories">
                          {laboratories.map(l => (
                            <option key={l._id} value={l._id}>
                              {l.name} ({l.labType?.toUpperCase() || 'LAB'} - Cap: {l.capacity})
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    </div>

                    {/* Conflict Warning Alert */}
                    {conflictWarning && (
                      <div className="p-3 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-start gap-2 text-xs text-amber-200">
                        <HiOutlineExclamationCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span>{conflictWarning}</span>
                      </div>
                    )}
                  </>
                ) : slotModal.actionType === 'break' ? (
                  <div className="p-6 rounded-xl bg-amber-500/10 border border-amber-500/20 text-center">
                    <HiOutlineClock className="w-10 h-10 text-amber-400 mx-auto mb-2" />
                    <h4 className="text-sm font-bold text-white">Set Period as Break</h4>
                    <p className="text-xs text-dark-400 mt-1">
                      This period will be marked as Lunch or Recess break on {slotModal.day}. Any assigned subject will be cleared.
                    </p>
                  </div>
                ) : (
                  <div className="p-6 rounded-xl bg-rose-500/10 border border-rose-500/20 text-center">
                    <HiOutlineTrash className="w-10 h-10 text-rose-400 mx-auto mb-2" />
                    <h4 className="text-sm font-bold text-white">Clear Schedule Slot</h4>
                    <p className="text-xs text-dark-400 mt-1">
                      This will remove the current subject and mark Period {slotModal.period} on {slotModal.day} as free.
                    </p>
                  </div>
                )}

                {/* Modal Action Buttons */}
                <div className="pt-4 border-t border-dark-800 flex items-center justify-between gap-3">
                  {/* Left: Quick remove if subject is currently present */}
                  {slotModal.actionType === 'assign' && getSlot(slotModal.day, slotModal.time)?.subject ? (
                    <button
                      type="button"
                      onClick={() => setSlotModal(prev => ({ ...prev, actionType: 'clear' }))}
                      className="py-1.5 px-3 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      <HiOutlineTrash className="w-3.5 h-3.5" />
                      Remove Subject
                    </button>
                  ) : <div />}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSlotModal(prev => ({ ...prev, isOpen: false }))}
                      className="btn-secondary text-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingSlot}
                      className="btn-primary text-xs flex items-center gap-1.5 shadow-md shadow-primary-600/20"
                    >
                      <HiOutlineCheckCircle className="w-4 h-4" />
                      {savingSlot ? 'Saving...' : 'Save Slot'}
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TimetableView;
