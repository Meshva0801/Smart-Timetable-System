import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getFaculties, getSubjects } from '../../services/api';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { HiOutlineBookOpen, HiSearch, HiOutlineClipboardCheck } from 'react-icons/hi';

const FacultySubjects = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState([]);
  const [facultyProfile, setFacultyProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchFacultySubjects = async () => {
      try {
        // 1. Get current faculty profile
        const profileRes = await getFaculties({ user: user._id });
        if (profileRes.data.data && profileRes.data.data.length > 0) {
          const faculty = profileRes.data.data[0];
          setFacultyProfile(faculty);

          // 2. Fetch subjects assigned to this faculty
          const subjectsRes = await getSubjects({ faculty: faculty._id });
          setSubjects(subjectsRes.data.data || []);
        } else {
          toast.error('Faculty profile not found');
        }
      } catch (error) {
        console.error('Failed to load faculty subjects:', error);
        toast.error('Failed to load subjects');
      } finally {
        setLoading(false);
      }
    };

    if (user?._id) {
      fetchFacultySubjects();
    }
  }, [user]);

  const filteredSubjects = subjects.filter(sub => 
    sub.name?.toLowerCase().includes(search.toLowerCase()) ||
    sub.code?.toLowerCase().includes(search.toLowerCase()) ||
    sub.course?.name?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return <div className="flex justify-center p-20"><div className="spinner" /></div>;
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-white">My Subjects</h1>
          <p className="text-dark-400 text-sm">Overview of subjects assigned to you this semester</p>
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <HiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-500" />
          <input
            type="text"
            className="form-input !pl-10"
            placeholder="Search subjects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {filteredSubjects.length === 0 ? (
        <div className="glass-card p-12 text-center text-dark-400">
          <HiOutlineBookOpen className="w-12 h-12 mx-auto text-dark-500 mb-3" />
          <p className="font-semibold text-white">No Subjects Found</p>
          <p className="text-sm text-dark-400 mt-1">You are not currently assigned to teach any subjects.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSubjects.map((subject, index) => (
            <motion.div
              key={subject._id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="glass-card p-6 flex flex-col justify-between hover:border-primary-500/25 transition-all group"
            >
              <div>
                <div className="flex justify-between items-start gap-4 mb-3">
                  <span className="badge badge-primary">{subject.code}</span>
                  <span className={`badge ${subject.type === 'lab' ? 'badge-success' : 'badge-info'}`}>
                    {subject.type?.toUpperCase()}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white group-hover:text-primary-400 transition-colors mb-2">
                  {subject.name}
                </h3>
                <p className="text-xs text-dark-400 mb-4">{subject.department?.name}</p>
                
                <div className="space-y-2 text-sm text-dark-300 border-t border-dark-800/50 pt-4">
                  <div className="flex justify-between">
                    <span className="text-dark-400">Course:</span>
                    <span className="font-medium text-white">{subject.course?.code}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-dark-400">Semester:</span>
                    <span className="font-medium text-white">Semester {subject.semester?.number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-dark-400">Weekly Workload:</span>
                    <span className="font-medium text-white">
                      {subject.type === 'lab' ? `${subject.labHours || 2} Hrs (Lab)` : `${subject.lectureHours || 3} Hrs (Lecture)`}
                    </span>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-dark-800/50">
                  <button
                    onClick={() => navigate('/faculty/attendance')}
                    className="w-full btn-secondary text-xs flex items-center justify-center gap-1.5 hover:border-primary-500/40 hover:text-primary-400"
                  >
                    <HiOutlineClipboardCheck className="w-4 h-4 text-emerald-400" />
                    Take Attendance
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default FacultySubjects;
