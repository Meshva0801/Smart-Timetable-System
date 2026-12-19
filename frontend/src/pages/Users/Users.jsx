import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import { HiOutlineKey, HiOutlineX, HiOutlineEye, HiOutlineEyeOff } from 'react-icons/hi';
import CrudPage from '../../components/common/CrudPage';
import { getUsers, updateUser, deleteUser, getDepartments, getCourses, adminChangeUserPassword } from '../../services/api';

const Users = () => {
  const [departments, setDepartments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [passwordModal, setPasswordModal] = useState(null); // holds the user object
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mustChangePassword, setMustChangePassword] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    getDepartments().then(res => {
      setDepartments(res.data.data.map(d => ({ value: d._id, label: d.name })));
    }).catch(console.error);
    
    getCourses().then(res => {
      setCourses(res.data.data.map(c => ({ value: c._id, label: `${c.code} - ${c.name}` })));
    }).catch(console.error);
  }, []);

  const openPasswordModal = (user) => {
    setPasswordModal(user);
    setNewPassword('');
    setConfirmPassword('');
    setMustChangePassword(true);
    setShowPassword(false);
  };

  const closePasswordModal = () => {
    setPasswordModal(null);
    setNewPassword('');
    setConfirmPassword('');
    setChangingPassword(false);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();

    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setChangingPassword(true);
    try {
      const res = await adminChangeUserPassword(passwordModal._id, {
        newPassword,
        mustChangePassword
      });
      toast.success(res.data.message || 'Password changed successfully');
      closePasswordModal();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to change password');
    } finally {
      setChangingPassword(false);
    }
  };

  const [semesterFilter, setSemesterFilter] = useState('all');
  const [enrollmentSort, setEnrollmentSort] = useState('none'); // 'none' | 'asc' | 'desc'

  const userFilterFn = (user) => {
    if (semesterFilter !== 'all') {
      if (semesterFilter === 'none') {
        if (user.semester) return false;
      } else {
        if (String(user.semester) !== String(semesterFilter)) return false;
      }
    }
    return true;
  };

  const userSortFn = (a, b) => {
    if (enrollmentSort === 'none') return 0;
    const valA = a.enrollmentNo || '';
    const valB = b.enrollmentNo || '';
    if (!valA && !valB) return 0;
    if (!valA) return 1;
    if (!valB) return -1;

    const numA = Number(valA);
    const numB = Number(valB);
    let res = 0;
    if (!isNaN(numA) && !isNaN(numB)) {
      res = numA - numB;
    } else {
      res = String(valA).localeCompare(String(valB), undefined, { numeric: true, sensitivity: 'base' });
    }
    return enrollmentSort === 'desc' ? -res : res;
  };

  const handleColumnSort = (key) => {
    if (key === 'enrollmentNo') {
      setEnrollmentSort(prev => (prev === 'asc' ? 'desc' : prev === 'desc' ? 'none' : 'asc'));
    }
  };

  const extraFilters = (
    <div className="flex flex-wrap items-center gap-2">
      {/* Semester Filter */}
      <div className="relative">
        <select
          value={semesterFilter}
          onChange={(e) => setSemesterFilter(e.target.value)}
          className="form-input !text-xs !py-2 !pr-8 !pl-3 font-medium bg-dark-900 border-dark-700 text-white hover:border-dark-600 focus:border-primary-500 rounded-lg cursor-pointer transition-colors shadow-sm"
          title="Filter by Semester"
        >
          <option value="all">🎓 All Semesters</option>
          <option value="1">Semester 1</option>
          <option value="2">Semester 2</option>
          <option value="3">Semester 3</option>
          <option value="4">Semester 4</option>
          <option value="5">Semester 5</option>
          <option value="6">Semester 6</option>
          <option value="7">Semester 7</option>
          <option value="8">Semester 8</option>
          <option value="none">No Semester (Staff)</option>
        </select>
      </div>

      {/* Enrollment Sort Dropdown */}
      <div className="relative">
        <select
          value={enrollmentSort}
          onChange={(e) => setEnrollmentSort(e.target.value)}
          className="form-input !text-xs !py-2 !pr-8 !pl-3 font-medium bg-dark-900 border-dark-700 text-white hover:border-dark-600 focus:border-primary-500 rounded-lg cursor-pointer transition-colors shadow-sm"
          title="Sort by Enrollment Number"
        >
          <option value="none">⇅ Sort Enrollment</option>
          <option value="asc">↑ Enrollment: Low → High</option>
          <option value="desc">↓ Enrollment: High → Low</option>
        </select>
      </div>

      {/* Reset Filter Button */}
      {(semesterFilter !== 'all' || enrollmentSort !== 'none') && (
        <button
          type="button"
          onClick={() => {
            setSemesterFilter('all');
            setEnrollmentSort('none');
          }}
          className="py-2 px-2.5 rounded-lg bg-dark-800 hover:bg-dark-700 text-dark-300 hover:text-white border border-dark-700 text-xs flex items-center gap-1 transition-colors"
          title="Reset Semester & Sorting Filters"
        >
          <HiOutlineX className="w-3.5 h-3.5 text-rose-400" />
          <span className="hidden sm:inline">Reset</span>
        </button>
      )}
    </div>
  );

  return (
    <>
      <CrudPage
        title="Users Management"
        itemName="User"
        fetchFn={getUsers}
        createFn={() => Promise.reject({ response: { data: { message: 'Create users via public registration or specific role creation' } } })}
        updateFn={updateUser}
        deleteFn={deleteUser}
        extraFilters={extraFilters}
        filterFn={userFilterFn}
        sortFn={userSortFn}
        onColumnSort={handleColumnSort}
        sortState={{ key: 'enrollmentNo', order: enrollmentSort }}
        columns={[
          { key: 'enrollmentNo', label: 'Enrollment No', sortable: true, render: (item) => item.enrollmentNo ? <span className="font-mono text-xs badge badge-primary">{item.enrollmentNo}</span> : '—' },
          { key: 'rollNo', label: 'Roll No', render: (item) => item.rollNo ? <span className="font-mono text-xs badge badge-secondary">{item.rollNo}</span> : '—' },
          { key: 'name', label: 'Name', render: (item) => (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary-600/20 flex items-center justify-center text-primary-400 font-bold text-xs">
                {item.name?.charAt(0)}
              </div>
              <span>{item.name}</span>
            </div>
          )},
          { key: 'email', label: 'Email' },
          { key: 'role', label: 'Role', render: (item) => (
            <span className={`badge ${
              item.role === 'admin' ? 'badge-danger' : 
              item.role === 'faculty' ? 'badge-success' : 'badge-primary'
            } capitalize`}>
              {item.role}
            </span>
          )},
          { key: 'department', label: 'Department', render: (item) => item.department?.name || '—' },
          { key: 'course', label: 'Course', render: (item) => item.course?.code ? (
            <div>
              <div>{item.course.code}</div>
              {item.semester && item.division && <div className="text-xs text-dark-400">Sem {item.semester} - Div {item.division}</div>}
            </div>
          ) : '—' },
          { key: 'hasFaceData', label: 'Face ID', render: (item) => (
            item.hasFaceData ? <span className="text-green-500">✓ Registered</span> : <span className="text-dark-500">—</span>
          )},
          { key: 'isActive', label: 'Status' }
        ]}
        formFields={[
          { name: 'enrollmentNo', label: 'Enrollment No (Students only)', type: 'text', placeholder: 'Optional for non-students' },
          { name: 'rollNo', label: 'Roll No (e.g. A01)', type: 'text' },
          { name: 'name', label: 'Full Name', type: 'text', required: true },
          { name: 'email', label: 'Email', type: 'email', required: true },
          { name: 'role', label: 'Role', type: 'select', required: true, options: [
            { value: 'student', label: 'Student' },
            { value: 'faculty', label: 'Faculty' },
            { value: 'admin', label: 'Admin' }
          ]},
          { name: 'department', label: 'Department', type: 'select', options: departments },
          { name: 'course', label: 'Course', type: 'select', options: courses },
          { name: 'semester', label: 'Semester', type: 'number', min: 1, max: 12 },
          { name: 'division', label: 'Division (e.g. A)', type: 'text' },
          { name: 'phone', label: 'Phone', type: 'text' },
          { name: 'isActive', label: 'Active Account', type: 'checkbox' }
        ]}
        extraRowActions={(item) => (
          <button
            onClick={() => openPasswordModal(item)}
            className="p-2 rounded-lg hover:bg-amber-500/10 text-dark-400 hover:text-amber-400 transition-colors"
            title="Change Password"
          >
            <HiOutlineKey className="w-4 h-4" />
          </button>
        )}
      />

      {/* Change Password Modal */}
      <AnimatePresence>
        {passwordModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="modal-overlay"
            onClick={(e) => e.target === e.currentTarget && closePasswordModal()}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="modal-content max-w-md"
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-amber-500/15 flex items-center justify-center">
                      <HiOutlineKey className="w-4 h-4 text-amber-400" />
                    </div>
                    Change Password
                  </h2>
                  <p className="text-dark-400 text-sm mt-1">
                    Set a new password for <span className="text-white font-medium">{passwordModal.name}</span>
                    <span className="text-dark-500 ml-1">({passwordModal.email})</span>
                  </p>
                </div>
                <button onClick={closePasswordModal} className="p-2 hover:bg-white/5 rounded-lg text-dark-400 hover:text-dark-200 transition-colors">
                  <HiOutlineX className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label className="form-label">New Password <span className="text-red-400">*</span></label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="form-input pr-10"
                      placeholder="Min 6 characters"
                      required
                      minLength={6}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-400 hover:text-dark-200 transition-colors"
                    >
                      {showPassword ? <HiOutlineEyeOff className="w-4 h-4" /> : <HiOutlineEye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="form-label">Confirm Password <span className="text-red-400">*</span></label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`form-input ${confirmPassword && newPassword !== confirmPassword ? 'border-red-500/50' : ''}`}
                    placeholder="Re-enter password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                  />
                  {confirmPassword && newPassword !== confirmPassword && (
                    <p className="text-red-400 text-xs mt-1">Passwords do not match</p>
                  )}
                </div>

                <div>
                  <label className="flex items-center gap-3 cursor-pointer p-3 rounded-lg bg-dark-800/50 border border-dark-700/50 hover:border-dark-600/50 transition-colors">
                    <input
                      type="checkbox"
                      checked={mustChangePassword}
                      onChange={(e) => setMustChangePassword(e.target.checked)}
                      className="w-4 h-4 rounded border-dark-600 text-primary-600 focus:ring-primary-500"
                    />
                    <div>
                      <span className="text-sm text-dark-200">Force password change on next login</span>
                      <p className="text-xs text-dark-500 mt-0.5">User will be required to set their own password when they log in</p>
                    </div>
                  </label>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={changingPassword || !newPassword || !confirmPassword || newPassword !== confirmPassword}
                    className="btn-primary flex-1 justify-center"
                  >
                    {changingPassword ? (
                      <span className="flex items-center gap-2">
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Changing...
                      </span>
                    ) : 'Change Password'}
                  </button>
                  <button type="button" onClick={closePasswordModal} className="btn-secondary flex-1 justify-center">Cancel</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Users;
