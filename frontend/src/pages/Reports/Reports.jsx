import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HiOutlineDocumentDownload,
  HiOutlinePrinter,
  HiOutlineDocumentText,
  HiOutlineEye,
  HiOutlineRefresh,
  HiSearch,
  HiOutlineTable,
  HiOutlineChartBar,
  HiOutlineUsers,
  HiOutlineCalendar,
  HiOutlineCube,
  HiOutlineClipboardCheck,
  HiOutlineShieldCheck
} from 'react-icons/hi';
import { toast } from 'react-toastify';
import { getReportPreview, exportReport } from '../../services/api';

const REPORT_OPTIONS = [
  { id: 'timetable', label: 'Master Timetable Schedule', icon: HiOutlineCalendar, desc: 'Complete breakdown of published timetable slots, courses, subjects, and rooms' },
  { id: 'faculty', label: 'Faculty Workload & Directory', icon: HiOutlineUsers, desc: 'Faculty members, designations, departments, assigned subjects, and weekly hours' },
  { id: 'attendance', label: 'Student Attendance Summary', icon: HiOutlineClipboardCheck, desc: 'Attendance session logs, headcount summaries, and attendance percentages' },
  { id: 'room', label: 'Classroom & Lab Utilization', icon: HiOutlineCube, desc: 'Classrooms and laboratories inventory, building, capacity, and status' },
  { id: 'audit', label: 'System Audit & Activity Logs', icon: HiOutlineShieldCheck, desc: 'Administrative actions, user activity history, logins, and timestamps' }
];

const Reports = () => {
  const [reportType, setReportType] = useState('timetable');
  const [format, setFormat] = useState('pdf');
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [downloading, setDownloading] = useState(false);

  // Live Report Preview Data
  const [previewData, setPreviewData] = useState(null);
  const [searchFilter, setSearchFilter] = useState('');

  // Fetch report preview
  const fetchPreview = async (type) => {
    const targetType = type || reportType;
    setLoadingPreview(true);
    try {
      const res = await getReportPreview({ type: targetType });
      setPreviewData(res.data);
      setSearchFilter('');
    } catch (error) {
      console.error('Failed to load report preview:', error);
      toast.error('Failed to load report data');
    } finally {
      setLoadingPreview(false);
    }
  };

  // Load initial preview on mount
  useEffect(() => {
    fetchPreview('timetable');
  }, []);

  // Handle Download File
  const handleDownload = async (targetType, targetFormat) => {
    const type = targetType || reportType;
    const fmt = targetFormat || format;

    setDownloading(true);
    const toastId = toast.loading(`Generating ${type.toUpperCase()} ${fmt.toUpperCase()} report...`);

    try {
      const res = await exportReport({ type, format: fmt });

      // Determine extension and mime type
      const extension = fmt === 'excel' ? 'xlsx' : fmt === 'pdf' ? 'pdf' : 'csv';
      const dateStr = new Date().toISOString().split('T')[0];
      const filename = `${type}_report_${dateStr}.${extension}`;

      // Create a blob URL and trigger browser download
      const mimeType =
        fmt === 'excel'
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : fmt === 'pdf'
          ? 'application/pdf'
          : 'text/csv;charset=utf-8;';

      const blob = new Blob([res.data], { type: mimeType });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Revoke after delay to allow browser to stream download safely
      setTimeout(() => {
        window.URL.revokeObjectURL(url);
      }, 2000);

      toast.update(toastId, {
        render: `${filename} downloaded successfully!`,
        type: 'success',
        isLoading: false,
        autoClose: 3000
      });
    } catch (error) {
      console.error('Export download error:', error);
      let errorMsg = 'Failed to download report. Please try another format.';
      if (error.response?.data instanceof Blob) {
        try {
          const text = await error.response.data.text();
          const parsed = JSON.parse(text);
          if (parsed.message) errorMsg = parsed.message;
        } catch (_) {}
      } else if (error.response?.data?.message) {
        errorMsg = error.response.data.message;
      }

      toast.update(toastId, {
        render: errorMsg,
        type: 'error',
        isLoading: false,
        autoClose: 4000
      });
    } finally {
      setDownloading(false);
    }
  };

  // Filtered preview rows
  const filteredRows = useMemo(() => {
    if (!previewData?.rows) return [];
    if (!searchFilter.trim()) return previewData.rows;
    const q = searchFilter.toLowerCase();
    return previewData.rows.filter(row =>
      Object.values(row).some(val =>
        String(val || '').toLowerCase().includes(q)
      )
    );
  }, [previewData, searchFilter]);

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary-500/20 to-purple-500/20 border border-primary-500/30 flex items-center justify-center text-primary-400">
              <HiOutlineDocumentText className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">Reports & Data Exports</h1>
              <p className="text-dark-400 text-xs">
                View live institutional reports or download formatted PDF, Excel (.xlsx), and CSV files
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="btn-secondary text-xs flex items-center gap-1.5"
            title="Print Active View"
          >
            <HiOutlinePrinter className="w-4 h-4" />
            Print
          </button>
        </div>
      </div>

      {/* Top Grid: Report Generator Configurator & Quick Export Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Report Generator Controls */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-6 lg:col-span-1 flex flex-col justify-between"
        >
          <div>
            <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <HiOutlineDocumentText className="text-primary-400 w-5 h-5" />
              Report Configuration
            </h2>

            <div className="space-y-4">
              <div>
                <label className="form-label text-xs">Report Category</label>
                <select
                  className="form-input text-xs"
                  value={reportType}
                  onChange={(e) => {
                    const newType = e.target.value;
                    setReportType(newType);
                    fetchPreview(newType);
                  }}
                >
                  {REPORT_OPTIONS.map(opt => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label text-xs">Download Format</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'pdf', label: 'PDF (.pdf)' },
                    { id: 'excel', label: 'Excel (.xlsx)' },
                    { id: 'csv', label: 'CSV (.csv)' }
                  ].map(fmt => (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => setFormat(fmt.id)}
                      className={`py-2 px-2 rounded-lg text-xs font-semibold border transition-all text-center ${
                        format === fmt.id
                          ? 'bg-primary-600 text-white border-primary-500 shadow-md shadow-primary-600/30'
                          : 'bg-dark-800/40 text-dark-300 border-dark-700/60 hover:text-white'
                      }`}
                    >
                      {fmt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-dark-800 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => fetchPreview(reportType)}
              disabled={loadingPreview}
              className="btn-secondary w-full justify-center text-xs flex items-center gap-2"
            >
              <HiOutlineEye className="w-4 h-4 text-emerald-400" />
              {loadingPreview ? 'Loading Preview...' : 'View Live Report'}
            </button>

            <button
              type="button"
              onClick={() => handleDownload(reportType, format)}
              disabled={downloading}
              className="btn-primary w-full justify-center text-xs flex items-center gap-2 shadow-lg shadow-primary-600/30"
            >
              <HiOutlineDocumentDownload className="w-4 h-4" />
              {downloading ? 'Generating Download...' : `Download ${format.toUpperCase()}`}
            </button>
          </div>
        </motion.div>

        {/* Quick 1-Click Export Cards */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-6 lg:col-span-2 flex flex-col justify-between"
        >
          <div>
            <h2 className="text-base font-bold text-white mb-1">Instant Academic Exports</h2>
            <p className="text-xs text-dark-400 mb-4">Click any report to view or download directly</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {REPORT_OPTIONS.map((item) => {
                const Icon = item.icon;
                const isSelected = reportType === item.id;

                return (
                  <div
                    key={item.id}
                    className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between ${
                      isSelected
                        ? 'bg-primary-950/20 border-primary-500/40 shadow-md shadow-primary-500/10'
                        : 'bg-dark-800/40 border-dark-700/40 hover:border-dark-600'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-primary-500/15 flex items-center justify-center text-primary-400">
                            <Icon className="w-4 h-4" />
                          </div>
                          <h4 className="text-xs font-bold text-white truncate max-w-[150px]">
                            {item.label}
                          </h4>
                        </div>
                      </div>
                      <p className="text-[11px] text-dark-400 line-clamp-2 mb-3">
                        {item.desc}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-dark-800/60">
                      <button
                        onClick={() => {
                          setReportType(item.id);
                          fetchPreview(item.id);
                        }}
                        className="flex-1 py-1 px-2 rounded-lg bg-dark-700/50 hover:bg-dark-700 text-white text-[11px] font-medium flex items-center justify-center gap-1 transition-colors"
                      >
                        <HiOutlineEye className="w-3.5 h-3.5 text-emerald-400" />
                        View
                      </button>
                      <button
                        onClick={() => handleDownload(item.id, 'excel')}
                        className="py-1 px-2.5 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 border border-emerald-500/30 text-[11px] font-medium flex items-center gap-1 transition-colors"
                        title="Download as Excel"
                      >
                        Excel
                      </button>
                      <button
                        onClick={() => handleDownload(item.id, 'pdf')}
                        className="py-1 px-2.5 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 border border-rose-500/30 text-[11px] font-medium flex items-center gap-1 transition-colors"
                        title="Download as PDF"
                      >
                        PDF
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.div>
      </div>

      {/* LIVE REPORT VIEWER SECTION */}
      <div className="space-y-4">
        {/* Viewer Header Strip */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <HiOutlineTable className="w-5 h-5 text-primary-400" />
              {previewData?.title || 'Report Viewer'}
            </h2>
            <p className="text-xs text-dark-400">
              Showing <strong className="text-white">{filteredRows.length}</strong> records
              {previewData?.rows && filteredRows.length !== previewData.rows.length && ` (filtered from ${previewData.rows.length})`}
            </p>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            {/* Live Search Input */}
            <div className="relative w-full sm:w-64">
              <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500" />
              <input
                type="text"
                placeholder="Search report data..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="form-input !pl-9 text-xs"
              />
            </div>

            <button
              onClick={() => fetchPreview(reportType)}
              disabled={loadingPreview}
              className="btn-secondary text-xs flex items-center gap-1.5 shrink-0"
              title="Refresh Data"
            >
              <HiOutlineRefresh className={`w-3.5 h-3.5 ${loadingPreview ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* KPI Metrics Cards */}
        {previewData?.summaryStats && previewData.summaryStats.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {previewData.summaryStats.map((stat, idx) => (
              <div
                key={idx}
                className="glass-card p-3.5 border border-dark-800/80 flex flex-col justify-between"
              >
                <span className="text-[11px] text-dark-400 uppercase tracking-wider block font-medium">
                  {stat.label}
                </span>
                <span className="text-2xl font-bold text-white mt-1">
                  {stat.value}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Data Table */}
        {loadingPreview ? (
          <div className="glass-card p-16 flex flex-col items-center justify-center gap-3">
            <div className="spinner" />
            <p className="text-xs text-dark-400">Loading report data...</p>
          </div>
        ) : !previewData || filteredRows.length === 0 ? (
          <div className="glass-card p-16 text-center text-dark-400">
            <HiOutlineDocumentText className="w-12 h-12 mx-auto text-dark-600 mb-2" />
            <p className="text-white font-semibold text-sm">No Report Data Available</p>
            <p className="text-xs text-dark-500 mt-1">
              {searchFilter ? 'No matching rows found for your search.' : 'There are no records for this report category yet.'}
            </p>
          </div>
        ) : (
          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto max-h-[550px]">
              <table className="w-full text-left text-xs">
                <thead className="bg-dark-900/90 text-dark-300 uppercase tracking-wider text-[11px] border-b border-dark-800 sticky top-0 z-10 backdrop-blur-md">
                  <tr>
                    <th className="py-3 px-4 w-12 text-center text-dark-500">#</th>
                    {previewData.columns?.map(col => (
                      <th key={col.key} className="py-3 px-4 whitespace-nowrap">
                        {col.header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-dark-800/60">
                  {filteredRows.map((row, rowIdx) => (
                    <tr key={rowIdx} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-2.5 px-4 text-center font-mono text-dark-500 text-[11px]">
                        {rowIdx + 1}
                      </td>
                      {previewData.columns?.map(col => {
                        const val = row[col.key];
                        return (
                          <td key={col.key} className="py-2.5 px-4 text-dark-200">
                            {/* Special Badges for Type and Status */}
                            {col.key === 'type' || col.key === 'status' ? (
                              <span
                                className={`badge text-[10px] uppercase font-semibold ${
                                  val === 'LAB' || val === 'Active'
                                    ? 'badge-success'
                                    : val === 'THEORY' || val === 'Classroom'
                                    ? 'badge-info'
                                    : 'badge-secondary'
                                }`}
                              >
                                {val}
                              </span>
                            ) : col.key === 'attendanceRate' ? (
                              <span
                                className={`badge text-[10px] font-bold ${
                                  parseInt(val) >= 75
                                    ? 'badge-success'
                                    : parseInt(val) >= 50
                                    ? 'badge-warning'
                                    : 'badge-danger'
                                }`}
                              >
                                {val}
                              </span>
                            ) : col.key === 'subjectCode' || col.key === 'employeeId' ? (
                              <span className="font-mono text-xs font-bold text-white badge badge-secondary">
                                {val || '—'}
                              </span>
                            ) : col.key === 'name' || col.key === 'subjectName' ? (
                              <span className="font-semibold text-white block">
                                {val || '—'}
                              </span>
                            ) : (
                              <span>{String(val ?? '—')}</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Reports;
