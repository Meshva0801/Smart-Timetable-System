import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { getTimetables, generateTimetable, getSemesters, getCourses, getDepartments, deleteTimetable, publishTimetable } from '../../services/api';
import { HiOutlinePlus, HiOutlineEye, HiOutlineTrash, HiOutlineCheck, HiOutlinePencilAlt } from 'react-icons/hi';

const TimetableList = () => {
  const [timetables, setTimetables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const navigate = useNavigate();

  // Form state
  const [semesters, setSemesters] = useState([]);
  const [courses, setCourses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [formData, setFormData] = useState({
    departmentId: '',
    courseId: '',
    semesterId: '',
    academicYear: '2024-2025'
  });

  useEffect(() => {
    fetchTimetables();
    loadFormData();
  }, []);

  const fetchTimetables = async () => {
    try {
      setLoading(true);
      const res = await getTimetables();
      setTimetables(res.data.data || []);
    } catch (error) {
      toast.error('Failed to load timetables');
    } finally {
      setLoading(false);
    }
  };

  const loadFormData = async () => {
    try {
      const [deptRes, courseRes, semRes] = await Promise.all([
        getDepartments(), getCourses(), getSemesters()
      ]);
      setDepartments(deptRes.data.data);
      setCourses(courseRes.data.data);
      setSemesters(semRes.data.data);
    } catch (error) {
      console.error('Failed to load form data', error);
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await generateTimetable(formData);
      if (res.data.success) {
        toast.success('Timetable generated successfully!');
        setShowGenerateModal(false);
        fetchTimetables();
        // Option to go directly to view
        if (res.data.stats?.totalConflicts > 0) {
          toast.warning(`Generated with ${res.data.stats.totalConflicts} conflicts. Needs manual review.`);
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to generate timetable');
    } finally {
      setGenerating(false);
    }
  };

  const handlePublish = async (id) => {
    if (window.confirm('Are you sure you want to publish this timetable? It will be visible to students and faculty.')) {
      try {
        await publishTimetable(id);
        toast.success('Timetable published');
        fetchTimetables();
      } catch (error) {
        toast.error('Failed to publish');
      }
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this timetable?')) {
      try {
        await deleteTimetable(id);
        toast.success('Timetable deleted');
        fetchTimetables();
      } catch (error) {
        toast.error('Failed to delete');
      }
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-xl font-bold text-white">Timetables</h1>
          <p className="text-dark-400 text-sm">Manage automatically generated timetables</p>
        </div>
        <button onClick={() => setShowGenerateModal(true)} className="btn-primary">
          <HiOutlinePlus className="w-5 h-5" /> Generate New
        </button>
      </div>

      <div className="glass-card p-6 overflow-x-auto">
        {loading ? (
          <div className="flex justify-center p-12"><div className="spinner" /></div>
        ) : timetables.length === 0 ? (
          <div className="text-center p-12 text-dark-400">
            No timetables found. Generate one to get started.
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Department</th>
                <th>Course</th>
                <th>Semester</th>
                <th>Academic Year</th>
                <th>Status</th>
                <th>Conflicts</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {timetables.map(tt => (
                <tr key={tt._id}>
                  <td>{tt.department?.code}</td>
                  <td>{tt.course?.code}</td>
                  <td>Sem {tt.semester?.number}</td>
                  <td>{tt.academicYear}</td>
                  <td>
                    <span className={`badge ${tt.status === 'published' ? 'badge-success' : 'badge-warning'}`}>
                      {tt.status}
                    </span>
                  </td>
                  <td>
                    {tt.conflicts?.length > 0 ? (
                      <span className="text-red-400 font-bold">{tt.conflicts.length}</span>
                    ) : (
                      <span className="text-green-500">None</span>
                    )}
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <button onClick={() => navigate(`/admin/timetable/${tt._id}`)} className="p-2 text-primary-400 hover:bg-primary-500/10 rounded" title="View Schedule">
                        <HiOutlineEye className="w-5 h-5" />
                      </button>
                      <button onClick={() => navigate(`/admin/timetable/${tt._id}?edit=true`)} className="p-2 text-amber-400 hover:bg-amber-500/10 rounded" title="Edit Timetable (Add/Remove Subjects)">
                        <HiOutlinePencilAlt className="w-5 h-5" />
                      </button>
                      {tt.status === 'draft' && (
                        <button onClick={() => handlePublish(tt._id)} className="p-2 text-green-400 hover:bg-green-500/10 rounded" title="Publish">
                          <HiOutlineCheck className="w-5 h-5" />
                        </button>
                      )}
                      <button onClick={() => handleDelete(tt._id)} className="p-2 text-red-400 hover:bg-red-500/10 rounded" title="Delete">
                        <HiOutlineTrash className="w-5 h-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showGenerateModal && (
        <div className="modal-overlay">
          <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="modal-content">
            <h2 className="text-xl font-bold mb-6 text-white">Generate Timetable Engine</h2>
            
            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="form-label">Department</label>
                <select 
                  className="form-input" 
                  value={formData.departmentId} 
                  onChange={e => setFormData({...formData, departmentId: e.target.value})}
                  required
                >
                  <option value="">Select Department</option>
                  {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
                </select>
              </div>

              <div>
                <label className="form-label">Course</label>
                <select 
                  className="form-input" 
                  value={formData.courseId} 
                  onChange={e => setFormData({...formData, courseId: e.target.value})}
                  required
                >
                  <option value="">Select Course</option>
                  {courses.filter(c => !formData.departmentId || c.department?._id === formData.departmentId || c.department === formData.departmentId).map(c => 
                    <option key={c._id} value={c._id}>{c.name}</option>
                  )}
                </select>
              </div>

              <div>
                <label className="form-label">Semester</label>
                <select 
                  className="form-input" 
                  value={formData.semesterId} 
                  onChange={e => setFormData({...formData, semesterId: e.target.value})}
                  required
                >
                  <option value="">Select Semester</option>
                  {semesters.filter(s => !formData.courseId || s.course?._id === formData.courseId || s.course === formData.courseId).map(s => 
                    <option key={s._id} value={s._id}>Semester {s.number} ({s.year})</option>
                  )}
                </select>
              </div>

              <div>
                <label className="form-label">Academic Year</label>
                <input 
                  type="text" 
                  className="form-input" 
                  value={formData.academicYear} 
                  onChange={e => setFormData({...formData, academicYear: e.target.value})}
                  required 
                />
              </div>

              <div className="bg-primary-900/30 p-4 rounded-lg mt-6 border border-primary-500/20">
                <p className="text-sm text-primary-200">
                  <strong>AI Engine Note:</strong> The smart algorithm will attempt to place all subjects while avoiding faculty clashes, double-booking rooms, and managing consecutive lab blocks. This may take a few moments.
                </p>
              </div>

              <div className="flex gap-4 mt-6">
                <button type="submit" disabled={generating} className="btn-primary flex-1 justify-center">
                  {generating ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Running Engine...
                    </span>
                  ) : 'Generate Now'}
                </button>
                <button type="button" onClick={() => setShowGenerateModal(false)} className="btn-secondary flex-1 justify-center">
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default TimetableList;
