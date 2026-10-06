const Subject = require('../models/Subject');
const Faculty = require('../models/Faculty');
const Classroom = require('../models/Classroom');
const Laboratory = require('../models/Laboratory');

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const PERIODS_PER_DAY = 8;

/**
 * Smart Timetable Generation Engine
 * Uses constraint-based scheduling with backtracking
 */
class TimetableEngine {
  constructor() {
    this.schedule = [];
    this.conflicts = [];
    this.facultySlotMap = {}; // Track faculty allocations globally
    this.roomSlotMap = {};    // Track room allocations globally
  }

  /**
   * Generate a complete weekly timetable for a semester/course
   */
  async generate({ semesterId, courseId, departmentId, workingDays, periodsPerDay }) {
    const days = workingDays || DAYS;
    const periods = periodsPerDay || PERIODS_PER_DAY;

    // 1. Fetch all required data
    const subjects = await Subject.find({
      semester: semesterId,
      course: courseId,
      isActive: true
    }).populate({
      path: 'faculty',
      populate: { path: 'user', select: 'name' }
    });

    const classrooms = await Classroom.find({ isAvailable: true }).sort({ capacity: -1 });
    const laboratories = await Laboratory.find({ isAvailable: true });
    const faculties = await Faculty.find({ isActive: true });

    if (subjects.length === 0) {
      throw new Error('No subjects found for this semester/course. Please add subjects first.');
    }
    if (classrooms.length === 0) {
      throw new Error('No classrooms available. Please add classrooms first.');
    }

    // 2. Build faculty availability map
    const facultyAvailability = {};
    for (const f of faculties) {
      facultyAvailability[f._id.toString()] = {
        availability: f.availability,
        maxHoursPerDay: f.maxHoursPerDay,
        dailyCount: {}
      };
      for (const day of days) {
        facultyAvailability[f._id.toString()].dailyCount[day] = 0;
      }
    }

    // 3. Create allocation tasks
    const tasks = [];

    // Lab subjects first (harder constraint - need consecutive slots)
    const labSubjects = subjects.filter(s => s.type === 'lab');
    const theorySubjects = subjects.filter(s => s.type !== 'lab');

    // Lab subjects: create tasks for consecutive 2-hour blocks
    for (const sub of labSubjects) {
      const totalLabSlots = sub.labHours || 2;
      const sessions = Math.ceil(totalLabSlots / 2);
      for (let i = 0; i < sessions; i++) {
        tasks.push({
          subject: sub,
          type: 'lab',
          duration: 2, // 2 consecutive periods
          priority: 1  // High priority
        });
      }
    }

    // Theory subjects: create tasks for each lecture hour
    for (const sub of theorySubjects) {
      const totalHours = sub.lectureHours || 3;
      for (let i = 0; i < totalHours; i++) {
        tasks.push({
          subject: sub,
          type: 'theory',
          duration: 1,
          priority: 2
        });
      }
    }

    // Sort by priority (labs first, then theory)
    tasks.sort((a, b) => a.priority - b.priority);

    // 4. Initialize empty schedule
    this.schedule = days.map(day => ({
      day,
      slots: Array.from({ length: periods }, (_, i) => {
        const periodNum = i + 1;
        const isBreak = periodNum === 4;
        return {
          period: periodNum,
          type: isBreak ? 'break' : 'free',
          subject: null,
          faculty: null,
          room: null,
          roomModel: 'Classroom'
        };
      })
    }));

    // 5. Allocate each task
    this.conflicts = [];
    this.facultySlotMap = {};
    this.roomSlotMap = {};

    for (const task of tasks) {
      const allocated = this._allocateTask(task, days, periods, classrooms, laboratories, facultyAvailability);
      if (!allocated) {
        this.conflicts.push({
          description: `Could not allocate ${task.subject.name} (${task.type}) - no available slot found`,
          severity: 'high',
          resolved: false
        });
      }
    }

    return {
      schedule: this.schedule,
      conflicts: this.conflicts,
      stats: {
        totalSubjects: subjects.length,
        totalAllocated: tasks.length - this.conflicts.length,
        totalConflicts: this.conflicts.length,
        utilizationPercent: Math.round(
          ((tasks.length - this.conflicts.length) / (days.length * periods)) * 100
        )
      }
    };
  }

  /**
   * Try to allocate a single task to an available slot
   */
  _allocateTask(task, days, periods, classrooms, laboratories, facultyAvailability) {
    const { subject, type, duration } = task;
    const facultyId = subject.faculty ? subject.faculty._id.toString() : null;

    // Shuffle days to distribute evenly
    const shuffledDays = [...days].sort(() => Math.random() - 0.5);

    for (const day of shuffledDays) {
      const dayIndex = days.indexOf(day);
      const daySchedule = this.schedule[dayIndex];

      for (let p = 0; p <= periods - duration; p++) {
        // Check if all required consecutive slots are free
        let allFree = true;
        for (let d = 0; d < duration; d++) {
          if (daySchedule.slots[p + d].type !== 'free') {
            allFree = false;
            break;
          }
        }
        if (!allFree) continue;

        // Check faculty availability
        if (facultyId) {
          const fa = facultyAvailability[facultyId];
          if (fa) {
            // Check day availability
            const dayAvail = fa.availability[day];
            if (dayAvail) {
              let facultyFree = true;
              for (let d = 0; d < duration; d++) {
                if (!dayAvail[p + d]) {
                  facultyFree = false;
                  break;
                }
              }
              if (!facultyFree) continue;
            }

            // Check max hours per day
            if (fa.dailyCount[day] + duration > fa.maxHoursPerDay) continue;

            // Check faculty not already booked at this slot globally
            let facultyBooked = false;
            for (let d = 0; d < duration; d++) {
              const slotKey = `${day}-${p + d}`;
              if (this.facultySlotMap[`${facultyId}-${slotKey}`]) {
                facultyBooked = true;
                break;
              }
            }
            if (facultyBooked) continue;
          }
        }

        // Find available room
        let room = null;
        let roomModel = 'Classroom';

        if (type === 'lab') {
          // Find an available laboratory
          for (const lab of laboratories) {
            let labFree = true;
            for (let d = 0; d < duration; d++) {
              const slotKey = `${day}-${p + d}`;
              if (this.roomSlotMap[`lab-${lab._id}-${slotKey}`]) {
                labFree = false;
                break;
              }
            }
            if (labFree) {
              room = lab;
              roomModel = 'Laboratory';
              break;
            }
          }
        } else {
          // Find an available classroom
          for (const cr of classrooms) {
            let crFree = true;
            for (let d = 0; d < duration; d++) {
              const slotKey = `${day}-${p + d}`;
              if (this.roomSlotMap[`cr-${cr._id}-${slotKey}`]) {
                crFree = false;
                break;
              }
            }
            if (crFree) {
              room = cr;
              roomModel = 'Classroom';
              break;
            }
          }
        }

        if (!room) continue; // No room available at this slot

        // ✅ All constraints satisfied — allocate!
        for (let d = 0; d < duration; d++) {
          daySchedule.slots[p + d] = {
            period: p + d + 1,
            type,
            subject: subject._id,
            faculty: subject.faculty ? subject.faculty._id : null,
            room: room._id,
            roomModel
          };

          // Mark slot as occupied
          const slotKey = `${day}-${p + d}`;
          if (facultyId) {
            this.facultySlotMap[`${facultyId}-${slotKey}`] = true;
          }
          const roomPrefix = type === 'lab' ? 'lab' : 'cr';
          this.roomSlotMap[`${roomPrefix}-${room._id}-${slotKey}`] = true;
        }

        // Update faculty daily count
        if (facultyId && facultyAvailability[facultyId]) {
          facultyAvailability[facultyId].dailyCount[day] += duration;
        }

        return true; // Successfully allocated
      }
    }

    return false; // Could not allocate
  }
}

module.exports = TimetableEngine;
