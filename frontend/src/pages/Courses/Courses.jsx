import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import Papa from 'papaparse';
import { HiOutlineUpload, HiOutlineX } from 'react-icons/hi';
import CrudPage from '../../components/common/CrudPage';
import { getCourses, createCourse, updateCourse, deleteCourse, getDepartments, getSemesters, bulkCreateUsers } from '../../services/api';

const Courses = () => {
  const [departments, setDepartments] = useState([]);
  const [coursesList, setCoursesList] = useState([]);
  const [semestersList, setSemestersList] = useState([]);
  const [departmentsRawList, setDepartmentsRawList] = useState([]);
  const [uploadModal, setUploadModal] = useState({ show: false, departmentId: '', courseId: '', semesterId: '' });
  const [csvFile, setCsvFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    getDepartments().then(res => {
      setDepartments(res.data.data.map(d => ({ value: d._id, label: d.name })));
      setDepartmentsRawList(res.data.data);
    }).catch(console.error);

    getCourses().then(res => {
      setCoursesList(res.data.data);
    }).catch(console.error);

    getSemesters().then(res => {
      setSemestersList(res.data.data);
    }).catch(console.error);
  }, []);

  const closeUploadModal = () => {
    setUploadModal({ show: false, departmentId: '', courseId: '', semesterId: '' });
    setCsvFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCsvUpload = async (e) => {
    e.preventDefault();
    if (!csvFile) return toast.warning('Please select a CSV file');
    if (!uploadModal.departmentId) return toast.warning('Please select a department');
    if (!uploadModal.courseId) return toast.warning('Please select a course');
    if (!uploadModal.semesterId) return toast.warning('Please select a semester');

    setIsUploading(true);
    Papa.parse(csvFile, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        try {
          // Check if data exists
          if (!results.data || results.data.length === 0) {
            toast.error('The CSV file is empty or invalid.');
            setIsUploading(false);
            return;
          }

          const selectedSemDoc = semestersList.find(s => s._id === uploadModal.semesterId);
          const selectedSemNumber = selectedSemDoc ? selectedSemDoc.number : undefined;

          // Support both original and user's CSV headers case-insensitively
          let students = results.data.map(row => {
            const getVal = (possibleKeys) => {
              const key = Object.keys(row).find(k => 
                possibleKeys.includes(k.trim().toLowerCase())
              );
              return key ? row[key] : undefined;
            };

            const enrollmentNo = getVal(['enrollmentno', 'enrollment no', 'enrollment_no'])?.toString().trim();
            const rollNo = getVal(['rollno', 'roll no', 'roll_no'])?.toString().trim();
            const name = getVal(['name', 'fullname', 'full name', 'full_name'])?.toString().trim();
            const email = getVal(['email', 'emailid', 'email id', 'email_id'])?.toString().trim();
            const phone = getVal(['phone', 'phoneno', 'phone no', 'phone_no', 'mobile'])?.toString().trim() || '';
            
            let division = getVal(['division', 'div'])?.toString().trim();
            let semesterVal = getVal(['semester', 'sem']);
            let semester = semesterVal ? parseInt(semesterVal, 10) : undefined;
            
            // If division is in format "5-B", parse semester as 5 and division as B
            if (division && division.includes('-')) {
              const parts = division.split('-');
              const parsedSem = parseInt(parts[0], 10);
              if (!isNaN(parsedSem)) {
                semester = parsedSem;
              }
              division = parts[1]?.trim() || division;
            }

            // Apply selected semester number from dropdown
            if (selectedSemNumber !== undefined) {
              semester = selectedSemNumber;
            }
            
            return {
              enrollmentNo,
              rollNo,
              semester,
              division,
              name,
              email,
              phone
            };
          }).filter(s => s.name && s.email && s.enrollmentNo);

          if (students.length === 0) {
            toast.error('No valid students found. Ensure enrollmentNo, name, and email are present.');
            setIsUploading(false);
            return;
          }

          // Auto partition into divisions if entry is more than 60
          if (students.length > 60) {
            students = students.map((student, index) => {
              const divIndex = Math.floor(index / 60);
              const division = String.fromCharCode(65 + divIndex); // A, B, C, D...
              return {
                ...student,
                division
              };
            });
          }

          const courseId = uploadModal.courseId;
          const departmentId = uploadModal.departmentId;

          const res = await bulkCreateUsers({
            students,
            course: courseId,
            department: departmentId
          });

          if (res.data.success) {
            toast.success(res.data.message || `${res.data.count} students uploaded successfully`);
            closeUploadModal();
          }
        } catch (error) {
          toast.error(error.response?.data?.message || 'Failed to upload students');
        } finally {
          setIsUploading(false);
        }
      },
      error: (error) => {
        toast.error('Error parsing CSV file');
        setIsUploading(false);
      }
    });
  };

  return (
    <>
      <CrudPage
        title="Courses"
        itemName="Course"
        fetchFn={getCourses}
        createFn={createCourse}
        updateFn={updateCourse}
        deleteFn={deleteCourse}
        columns={[
          { key: 'name', label: 'Name' },
          { key: 'code', label: 'Code', render: (item) => <span className="badge badge-primary">{item.code}</span> },
          { key: 'department', label: 'Department' },
          { key: 'duration', label: 'Duration (Yrs)' },
          { key: 'type', label: 'Type' },
          { key: 'isActive', label: 'Status' }
        ]}
        extraRowActions={(course) => {
          let deptId = course.department;
          if (deptId && typeof deptId === 'object') {
            deptId = deptId._id;
          }
          return (
            <button 
              onClick={() => setUploadModal({ 
                show: true, 
                departmentId: deptId || '', 
                courseId: course._id || '', 
                semesterId: '' 
              })} 
              className="p-2 rounded-lg hover:bg-success-500/10 text-dark-400 hover:text-success-400 transition-colors" 
              title="Upload Students CSV"
            >
              <HiOutlineUpload className="w-4 h-4" />
            </button>
          );
        }}
        formFields={[
          { name: 'name', label: 'Course Name', type: 'text', required: true, placeholder: 'e.g., Bachelor of Technology' },
          { name: 'code', label: 'Code', type: 'text', required: true, placeholder: 'e.g., BTECH-CSE' },
          { name: 'department', label: 'Department', type: 'select', options: departments, required: true },
          { name: 'duration', label: 'Duration (Years)', type: 'number', required: true, min: 1, max: 6 },
          { name: 'type', label: 'Course Type', type: 'select', required: true, options: [
            { value: 'UG', label: 'Undergraduate (UG)' },
            { value: 'PG', label: 'Postgraduate (PG)' },
            { value: 'Diploma', label: 'Diploma' },
            { value: 'Certificate', label: 'Certificate' }
          ]},
          { name: 'totalSemesters', label: 'Total Semesters', type: 'number', required: true, min: 1, max: 12 },
          { name: 'description', label: 'Description', type: 'textarea', placeholder: 'Brief description...' },
          { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true }
        ]}
      />

      {/* CSV Upload Modal */}
      <AnimatePresence>
        {uploadModal.show && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="modal-overlay z-[100]"
            onClick={(e) => e.target === e.currentTarget && closeUploadModal()}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="modal-content max-w-md"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-white">Bulk Add Students</h2>
                <button onClick={closeUploadModal} className="p-2 hover:bg-white/5 rounded-lg text-dark-400 hover:text-dark-200 transition-colors">
                  <HiOutlineX className="w-5 h-5" />
                </button>
              </div>

              <div className="mb-4">
                <p className="text-sm text-dark-300">
                  Upload a CSV file to enroll students. Verify or select the target options below.
                </p>
                <p className="text-xs text-dark-400 mt-2 bg-dark-900 p-3 rounded-lg border border-dark-800">
                  Required columns:<br />
                  <code className="text-primary-400">Enrollment No, Full Name, Email</code><br />
                  Optional columns:<br />
                  <code className="text-primary-400">Roll No, Div (e.g. 5-B), Phone</code>
                </p>
              </div>

              <form onSubmit={handleCsvUpload} className="space-y-4">
                <div>
                  <label className="form-label">Department</label>
                  <select
                    className="form-input"
                    value={uploadModal.departmentId}
                    onChange={(e) => {
                      const deptId = e.target.value;
                      setUploadModal(prev => ({ ...prev, departmentId: deptId, courseId: '', semesterId: '' }));
                    }}
                    required
                  >
                    <option value="">Select Department</option>
                    {departmentsRawList.map(d => (
                      <option key={d._id} value={d._id}>{d.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="form-label">Course</label>
                  <select
                    className="form-input"
                    value={uploadModal.courseId}
                    onChange={(e) => {
                      const courseId = e.target.value;
                      setUploadModal(prev => ({ ...prev, courseId: courseId, semesterId: '' }));
                    }}
                    required
                  >
                    <option value="">Select Course</option>
                    {coursesList
                      .filter(c => {
                        let deptId = c.department;
                        if (deptId && typeof deptId === 'object') deptId = deptId._id;
                        return !uploadModal.departmentId || deptId === uploadModal.departmentId;
                      })
                      .map(c => (
                        <option key={c._id} value={c._id}>{c.name}</option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="form-label">Semester</label>
                  <select
                    className="form-input"
                    value={uploadModal.semesterId}
                    onChange={(e) => {
                      setUploadModal(prev => ({ ...prev, semesterId: e.target.value }));
                    }}
                    required
                  >
                    <option value="">Select Semester</option>
                    {semestersList
                      .filter(s => {
                        let courseId = s.course;
                        if (courseId && typeof courseId === 'object') courseId = courseId._id;
                        return !uploadModal.courseId || courseId === uploadModal.courseId;
                      })
                      .map(s => (
                        <option key={s._id} value={s._id}>Semester {s.number} ({s.year})</option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="form-label">Select CSV File</label>
                  <input
                    type="file"
                    accept=".csv"
                    ref={fileInputRef}
                    onChange={(e) => setCsvFile(e.target.files[0])}
                    className="form-input !p-2 cursor-pointer"
                    required
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button type="submit" disabled={isUploading || !csvFile} className="btn-primary flex-1 justify-center">
                    {isUploading ? (
                      <span className="flex items-center gap-2">
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Uploading...
                      </span>
                    ) : 'Upload CSV'}
                  </button>
                  <button type="button" onClick={closeUploadModal} disabled={isUploading} className="btn-secondary flex-1 justify-center">
                    Cancel
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Courses;
