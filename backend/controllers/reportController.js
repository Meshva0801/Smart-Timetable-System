const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');
const User = require('../models/User');
const Semester = require('../models/Semester');
const Faculty = require('../models/Faculty');
const Timetable = require('../models/Timetable');
const Subject = require('../models/Subject');
const Classroom = require('../models/Classroom');
const Laboratory = require('../models/Laboratory');
const Attendance = require('../models/Attendance');
const ActivityLog = require('../models/ActivityLog');
const Course = require('../models/Course');
const Department = require('../models/Department');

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

// Helper to gather report data
const fetchReportData = async (type) => {
  switch (type) {
    case 'faculty': {
      const faculties = await Faculty.find()
        .populate('user', 'name email phone')
        .populate('department', 'name code')
        .sort({ employeeId: 1 });

      const subjects = await Subject.find().select('name code faculty lectureHours labHours type');

      const facultySubjectsMap = {};
      subjects.forEach(sub => {
        if (!sub.faculty) return;
        const fid = sub.faculty.toString();
        if (!facultySubjectsMap[fid]) facultySubjectsMap[fid] = [];
        facultySubjectsMap[fid].push(sub);
      });

      const rows = faculties.map(f => {
        const assigned = facultySubjectsMap[f._id.toString()] || [];
        const totalHours = assigned.reduce((acc, s) => acc + (s.lectureHours || 0) + (s.labHours || 0), 0);
        const subjectNames = assigned.map(s => `${s.code} (${s.name})`).join(', ') || 'None';

        return {
          employeeId: f.employeeId,
          name: f.user?.name || 'Faculty Member',
          email: f.user?.email || 'N/A',
          department: f.department?.name || 'General Academic',
          designation: f.designation || 'Faculty',
          specialization: f.specialization || '—',
          assignedSubjects: subjectNames,
          totalAssigned: assigned.length,
          weeklyHours: totalHours
        };
      });

      const columns = [
        { header: 'Employee ID', key: 'employeeId', width: 16 },
        { header: 'Faculty Name', key: 'name', width: 25 },
        { header: 'Department', key: 'department', width: 22 },
        { header: 'Designation', key: 'designation', width: 20 },
        { header: 'Subjects Taught', key: 'assignedSubjects', width: 35 },
        { header: 'Weekly Hours', key: 'weeklyHours', width: 15 }
      ];

      return {
        title: 'Faculty Workload & Directory Report',
        columns,
        rows,
        summaryStats: [
          { label: 'Total Faculty', value: faculties.length },
          { label: 'Total Assigned Classes', value: subjects.filter(s => s.faculty).length },
          { label: 'Avg Weekly Hours', value: rows.length ? Math.round(rows.reduce((a, b) => a + b.weeklyHours, 0) / rows.length) : 0 }
        ]
      };
    }

    case 'timetable': {
      const timetables = await Timetable.find()
        .populate('course', 'name code')
        .populate('semester', 'number year')
        .populate('department', 'name code')
        .populate({
          path: 'schedule.slots.subject',
          select: 'name code type'
        })
        .populate({
          path: 'schedule.slots.faculty',
          populate: { path: 'user', select: 'name' }
        })
        .populate({
          path: 'schedule.slots.room',
          select: 'name building capacity'
        });

      const rows = [];
      timetables.forEach(tt => {
        if (!tt.schedule) return;
        tt.schedule.forEach(daySched => {
          if (!daySched.slots) return;
          daySched.slots.forEach(slot => {
            if (!slot.subject || slot.type === 'free' || slot.type === 'break') return;

            rows.push({
              course: tt.course?.code || tt.course?.name || 'Course',
              semester: `Sem ${tt.semester?.number || 1}`,
              academicYear: tt.academicYear,
              status: (tt.status || 'draft').toUpperCase(),
              day: (daySched.day || 'Day').toUpperCase(),
              period: `Period ${slot.period}`,
              time: PERIOD_TIMES[slot.period - 1] || 'Session',
              subjectCode: slot.subject?.code || '—',
              subjectName: slot.subject?.name || '—',
              type: slot.type?.toUpperCase() || 'THEORY',
              faculty: slot.faculty?.user?.name || 'Faculty',
              room: slot.room?.name || 'TBD'
            });
          });
        });
      });

      // Sort by day, period
      const dayOrder = { MONDAY: 1, TUESDAY: 2, WEDNESDAY: 3, THURSDAY: 4, FRIDAY: 5, SATURDAY: 6 };
      rows.sort((a, b) => (dayOrder[a.day] || 9) - (dayOrder[b.day] || 9));

      const columns = [
        { header: 'Course', key: 'course', width: 14 },
        { header: 'Semester', key: 'semester', width: 12 },
        { header: 'Status', key: 'status', width: 12 },
        { header: 'Day', key: 'day', width: 14 },
        { header: 'Period', key: 'period', width: 12 },
        { header: 'Time Slot', key: 'time', width: 18 },
        { header: 'Subject Code', key: 'subjectCode', width: 15 },
        { header: 'Subject Name', key: 'subjectName', width: 28 },
        { header: 'Type', key: 'type', width: 12 },
        { header: 'Faculty', key: 'faculty', width: 22 },
        { header: 'Room / Lab', key: 'room', width: 15 }
      ];

      return {
        title: 'Master Timetable Schedule Report',
        columns,
        rows,
        summaryStats: [
          { label: 'Total Timetables', value: timetables.length },
          { label: 'Published Schedules', value: timetables.filter(t => t.status === 'published').length },
          { label: 'Total Scheduled Slots', value: rows.length },
          { label: 'Theory Slots', value: rows.filter(r => r.type === 'THEORY').length },
          { label: 'Lab Sessions', value: rows.filter(r => r.type === 'LAB').length }
        ]
      };
    }

    case 'room': {
      // Classroom doesn't have department field; Laboratory does
      const classrooms = await Classroom.find();
      const laboratories = await Laboratory.find().populate('department', 'name code');

      const rows = [
        ...classrooms.map(c => ({
          name: c.name,
          type: c.type ? c.type.charAt(0).toUpperCase() + c.type.slice(1) : 'Classroom',
          building: c.building || 'Main Campus',
          capacity: c.capacity || 60,
          department: 'General Academic',
          status: c.isAvailable !== false ? 'Available' : 'Unavailable'
        })),
        ...laboratories.map(l => ({
          name: l.name,
          type: 'Laboratory',
          building: l.building || 'Main Campus',
          capacity: l.capacity || 30,
          department: l.department?.name || 'General Academic',
          status: l.isAvailable !== false ? 'Available' : 'Unavailable'
        }))
      ];

      rows.sort((a, b) => a.name.localeCompare(b.name));

      const columns = [
        { header: 'Room Name', key: 'name', width: 20 },
        { header: 'Room Type', key: 'type', width: 16 },
        { header: 'Building', key: 'building', width: 18 },
        { header: 'Seating Capacity', key: 'capacity', width: 16 },
        { header: 'Department', key: 'department', width: 24 },
        { header: 'Status', key: 'status', width: 14 }
      ];

      return {
        title: 'Classroom & Laboratory Utilization Report',
        columns,
        rows,
        summaryStats: [
          { label: 'Total Classrooms', value: classrooms.length },
          { label: 'Total Laboratories', value: laboratories.length },
          { label: 'Combined Capacity', value: rows.reduce((a, b) => a + Number(b.capacity || 0), 0) },
          { label: 'Available Facilities', value: rows.filter(r => r.status === 'Available').length }
        ]
      };
    }

    case 'attendance': {
      const sessions = await Attendance.find()
        .populate('subject', 'name code')
        .populate({
          path: 'faculty',
          populate: { path: 'user', select: 'name' }
        })
        .sort({ date: -1, period: 1 });

      const rows = sessions.map(s => {
        const total = (s.totalPresent || 0) + (s.totalAbsent || 0) + (s.totalLate || 0);
        const rate = total > 0 ? Math.round(((s.totalPresent + s.totalLate) / total) * 100) : 0;
        const formattedDate = new Date(s.date).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });

        return {
          date: formattedDate,
          period: `Period ${s.period}`,
          subjectCode: s.subject?.code || '—',
          subjectName: s.subject?.name || '—',
          faculty: s.faculty?.user?.name || 'Faculty',
          division: s.division ? `Div ${s.division}` : 'All',
          present: s.totalPresent || 0,
          absent: s.totalAbsent || 0,
          late: s.totalLate || 0,
          totalStudents: total,
          attendanceRate: `${rate}%`,
          remarks: s.remarks || '—'
        };
      });

      const columns = [
        { header: 'Date', key: 'date', width: 16 },
        { header: 'Period', key: 'period', width: 12 },
        { header: 'Subject Code', key: 'subjectCode', width: 14 },
        { header: 'Subject Name', key: 'subjectName', width: 25 },
        { header: 'Division', key: 'division', width: 12 },
        { header: 'Faculty', key: 'faculty', width: 20 },
        { header: 'Present', key: 'present', width: 12 },
        { header: 'Absent', key: 'absent', width: 12 },
        { header: 'Attendance %', key: 'attendanceRate', width: 15 },
        { header: 'Topic / Remarks', key: 'remarks', width: 25 }
      ];

      const totalRecorded = rows.reduce((a, b) => a + b.totalStudents, 0);
      const totalPresent = rows.reduce((a, b) => a + b.present + b.late, 0);
      const avgRate = totalRecorded > 0 ? Math.round((totalPresent / totalRecorded) * 100) : 0;

      return {
        title: 'Student Attendance Logs & Summary Report',
        columns,
        rows,
        summaryStats: [
          { label: 'Total Sessions Recorded', value: rows.length },
          { label: 'Total Student Attendance Marked', value: totalRecorded },
          { label: 'Average Attendance Rate', value: `${avgRate}%` }
        ]
      };
    }

    case 'audit':
    default: {
      const logs = await ActivityLog.find()
        .populate('user', 'name email role')
        .sort({ createdAt: -1 })
        .limit(100);

      const rows = logs.map(l => ({
        timestamp: new Date(l.createdAt).toLocaleString('en-US'),
        user: l.user ? `${l.user.name} (${l.user.role})` : 'System',
        action: l.action || 'Action',
        module: l.module || 'System',
        details: l.details || '—',
        ipAddress: l.ipAddress || '—'
      }));

      const columns = [
        { header: 'Date & Time', key: 'timestamp', width: 22 },
        { header: 'User / Actor', key: 'user', width: 25 },
        { header: 'Action', key: 'action', width: 20 },
        { header: 'Module', key: 'module', width: 16 },
        { header: 'Activity Details', key: 'details', width: 35 },
        { header: 'IP Address', key: 'ipAddress', width: 16 }
      ];

      return {
        title: 'System Audit & Activity Log Report',
        columns,
        rows,
        summaryStats: [
          { label: 'Total Logs', value: logs.length },
          { label: 'Unique Modules', value: [...new Set(logs.map(l => l.module))].length },
          { label: 'Latest Action', value: logs[0]?.action || 'None' }
        ]
      };
    }
  }
};

// @desc    Get report preview data for viewing on screen
// @route   GET /api/reports/preview
// @access  Private (Admin, Faculty)
exports.getReportPreview = async (req, res) => {
  try {
    const { type = 'timetable' } = req.query;
    const reportData = await fetchReportData(type);

    res.json({
      success: true,
      reportType: type,
      ...reportData
    });
  } catch (error) {
    console.error('Report preview error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Export report as PDF, Excel, or CSV
// @route   GET /api/reports/export
// @access  Private (Admin, Faculty)
exports.exportReport = async (req, res) => {
  try {
    const { type = 'timetable', format = 'pdf' } = req.query;
    const report = await fetchReportData(type);
    const dateStr = new Date().toISOString().split('T')[0];
    const safeFilename = `${type}_report_${dateStr}`;

    // 1. CSV EXPORT
    if (format === 'csv') {
      const headers = report.columns.map(c => `"${c.header.replace(/"/g, '""')}"`).join(',');
      const rows = report.rows.map(r =>
        report.columns
          .map(c => `"${String(r[c.key] ?? '').replace(/"/g, '""')}"`)
          .join(',')
      );
      const csvContent = [headers, ...rows].join('\r\n');

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}.csv"`);
      return res.send(csvContent);
    }

    // 2. EXCEL EXPORT
    if (format === 'excel') {
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'Smart Timetable System';
      workbook.created = new Date();

      const worksheet = workbook.addWorksheet('Report');

      // Add title block
      worksheet.mergeCells('A1', `${String.fromCharCode(64 + report.columns.length)}1`);
      const titleCell = worksheet.getCell('A1');
      titleCell.value = report.title;
      titleCell.font = { name: 'Arial', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
      titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
      worksheet.getRow(1).height = 40;

      // Add metadata row
      worksheet.mergeCells('A2', `${String.fromCharCode(64 + report.columns.length)}2`);
      const metaCell = worksheet.getCell('A2');
      metaCell.value = `Generated on ${new Date().toLocaleString('en-US')} | Smart Timetable Management System`;
      metaCell.font = { name: 'Arial', size: 10, italic: true, color: { argb: 'FF64748B' } };
      metaCell.alignment = { horizontal: 'center' };
      worksheet.getRow(2).height = 20;

      // Add empty spacing row
      worksheet.addRow([]);

      // Setup table header
      const headerRowIndex = 4;
      worksheet.columns = report.columns.map(col => ({
        key: col.key,
        width: col.width || 20
      }));

      const headerValues = {};
      report.columns.forEach(col => {
        headerValues[col.key] = col.header;
      });
      const headerRow = worksheet.getRow(headerRowIndex);
      headerRow.values = headerValues;
      headerRow.height = 28;

      headerRow.eachCell((cell) => {
        cell.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2563EB' } }; // primary blue
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } }
        };
      });

      // Add data rows
      report.rows.forEach((row, i) => {
        const addedRow = worksheet.addRow(row);
        addedRow.height = 22;
        addedRow.eachCell((cell) => {
          cell.font = { name: 'Arial', size: 10 };
          cell.alignment = { vertical: 'middle' };
          // Alternate zebra striping
          if (i % 2 === 1) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
          }
          cell.border = {
            bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } }
          };
        });
      });

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}.xlsx"`);
      await workbook.xlsx.write(res);
      return res.end();
    }

    // 3. PDF EXPORT
    if (format === 'pdf') {
      const doc = new PDFDocument({ margin: 40, size: 'A4', layout: report.columns.length > 6 ? 'landscape' : 'portrait' });

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}.pdf"`);
      doc.pipe(res);

      // Header Banner
      doc.fontSize(18).font('Helvetica-Bold').text(report.title, { align: 'center' });
      doc.moveDown(0.25);
      doc.fontSize(10).font('Helvetica-Oblique').fillColor('#64748B')
        .text(`Generated on ${new Date().toLocaleString('en-US')} • Smart Timetable System`, { align: 'center' });
      doc.moveDown(0.75);

      // Summary Stats Pills
      if (report.summaryStats && report.summaryStats.length > 0) {
        const statText = report.summaryStats.map(s => `${s.label}: ${s.value}`).join('   |   ');
        doc.fontSize(9).font('Helvetica-Bold').fillColor('#1E293B').text(statText, { align: 'center' });
        doc.moveDown(0.75);
      }

      // Divider line
      doc.strokeColor('#CBD5E1').lineWidth(1).moveTo(40, doc.y).lineTo(doc.page.width - 40, doc.y).stroke();
      doc.moveDown(0.5);

      // Simple Table layout for PDF
      const usableWidth = doc.page.width - 80;
      const colWidth = usableWidth / report.columns.length;
      let startY = doc.y;

      // Table Header Row
      doc.rect(40, startY, usableWidth, 22).fill('#2563EB');
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(8.5);

      report.columns.forEach((col, idx) => {
        doc.text(col.header, 42 + idx * colWidth, startY + 6, {
          width: colWidth - 4,
          align: 'left',
          ellipsis: true
        });
      });

      doc.y = startY + 24;

      // Table Data Rows
      report.rows.forEach((row, rowIdx) => {
        // Auto page break check
        if (doc.y > doc.page.height - 50) {
          doc.addPage({ margin: 40, size: 'A4', layout: report.columns.length > 6 ? 'landscape' : 'portrait' });
          startY = doc.y;
          // Re-draw header on new page
          doc.rect(40, startY, usableWidth, 20).fill('#2563EB');
          doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(8.5);
          report.columns.forEach((col, idx) => {
            doc.text(col.header, 42 + idx * colWidth, startY + 6, { width: colWidth - 4, ellipsis: true });
          });
          doc.y = startY + 22;
        }

        const currentY = doc.y;
        if (rowIdx % 2 === 1) {
          doc.rect(40, currentY, usableWidth, 18).fill('#F8FAFC');
        }

        doc.fillColor('#1E293B').font('Helvetica').fontSize(8);
        report.columns.forEach((col, idx) => {
          const val = String(row[col.key] ?? '');
          doc.text(val, 42 + idx * colWidth, currentY + 4, {
            width: colWidth - 4,
            ellipsis: true
          });
        });

        doc.y = currentY + 18;
      });

      doc.end();
      return;
    }

    res.status(400).json({ success: false, message: 'Invalid format requested' });
  } catch (error) {
    console.error('Report export error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
