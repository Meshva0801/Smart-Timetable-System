import { useState } from 'react';
import { motion } from 'framer-motion';
import { HiOutlineDocumentDownload, HiOutlinePrinter, HiOutlineDocumentText } from 'react-icons/hi';
import { toast } from 'react-toastify';

const Reports = () => {
  const [reportType, setReportType] = useState('timetable');
  const [format, setFormat] = useState('pdf');
  const [loading, setLoading] = useState(false);

  const handleGenerateReport = (e) => {
    e.preventDefault();
    setLoading(true);
    
    // Simulate report generation
    setTimeout(() => {
      setLoading(false);
      toast.success(`${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report generated successfully in ${format.toUpperCase()} format!`);
      // In a real scenario, this would trigger a file download from the backend
    }, 1500);
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-white">Reports & Exports</h1>
        <p className="text-dark-400 text-sm">Generate academic and administrative reports</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Report Generator */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <HiOutlineDocumentText className="text-primary-400" /> Report Configuration
          </h2>
          
          <form onSubmit={handleGenerateReport} className="space-y-5">
            <div>
              <label className="form-label">Report Type</label>
              <select 
                className="form-input" 
                value={reportType} 
                onChange={(e) => setReportType(e.target.value)}
              >
                <option value="timetable">Master Timetable</option>
                <option value="faculty">Faculty Workload</option>
                <option value="room">Classroom Utilization</option>
                <option value="attendance">Biometric Attendance Logs</option>
              </select>
            </div>

            <div>
              <label className="form-label">Export Format</label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="radio" 
                    name="format" 
                    value="pdf" 
                    checked={format === 'pdf'} 
                    onChange={(e) => setFormat(e.target.value)}
                    className="text-primary-500 focus:ring-primary-500"
                  />
                  <span className="text-sm text-dark-200">PDF Document</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="radio" 
                    name="format" 
                    value="excel" 
                    checked={format === 'excel'} 
                    onChange={(e) => setFormat(e.target.value)}
                    className="text-primary-500 focus:ring-primary-500"
                  />
                  <span className="text-sm text-dark-200">Excel Spreadsheet</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="radio" 
                    name="format" 
                    value="csv" 
                    checked={format === 'csv'} 
                    onChange={(e) => setFormat(e.target.value)}
                    className="text-primary-500 focus:ring-primary-500"
                  />
                  <span className="text-sm text-dark-200">CSV Data</span>
                </label>
              </div>
            </div>

            <div className="pt-4 flex gap-4">
              <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Generating...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <HiOutlineDocumentDownload className="w-5 h-5" /> Generate Report
                  </span>
                )}
              </button>
              <button type="button" className="btn-secondary" onClick={() => window.print()}>
                <HiOutlinePrinter className="w-5 h-5" /> Print
              </button>
            </div>
          </form>
        </motion.div>

        {/* Quick Reports */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card p-6">
          <h2 className="text-lg font-bold text-white mb-4">Quick Exports</h2>
          
          <div className="space-y-3">
            <button className="w-full flex items-center justify-between p-4 rounded-xl bg-dark-900/50 hover:bg-primary-900/20 border border-transparent hover:border-primary-500/20 transition-all text-left group">
              <div>
                <p className="font-semibold text-white group-hover:text-primary-400 transition-colors">Current Semester Master Schedule</p>
                <p className="text-xs text-dark-400 mt-1">Export all published timetables for the active semester</p>
              </div>
              <HiOutlineDocumentDownload className="w-6 h-6 text-dark-500 group-hover:text-primary-400 transition-colors" />
            </button>
            
            <button className="w-full flex items-center justify-between p-4 rounded-xl bg-dark-900/50 hover:bg-emerald-900/20 border border-transparent hover:border-emerald-500/20 transition-all text-left group">
              <div>
                <p className="font-semibold text-white group-hover:text-emerald-400 transition-colors">Faculty Directory & Workload</p>
                <p className="text-xs text-dark-400 mt-1">List of all faculty members and their assigned hours</p>
              </div>
              <HiOutlineDocumentDownload className="w-6 h-6 text-dark-500 group-hover:text-emerald-400 transition-colors" />
            </button>
            
            <button className="w-full flex items-center justify-between p-4 rounded-xl bg-dark-900/50 hover:bg-amber-900/20 border border-transparent hover:border-amber-500/20 transition-all text-left group">
              <div>
                <p className="font-semibold text-white group-hover:text-amber-400 transition-colors">System Audit Log</p>
                <p className="text-xs text-dark-400 mt-1">Export recent administrative actions and logins</p>
              </div>
              <HiOutlineDocumentDownload className="w-6 h-6 text-dark-500 group-hover:text-amber-400 transition-colors" />
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Reports;
