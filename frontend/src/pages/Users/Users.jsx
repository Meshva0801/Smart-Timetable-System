import { useState, useEffect } from 'react';
import CrudPage from '../../components/common/CrudPage';
import { getUsers, updateUser, deleteUser, getDepartments, getCourses } from '../../services/api';

const Users = () => {
  const [departments, setDepartments] = useState([]);
  const [courses, setCourses] = useState([]);

  useEffect(() => {
    getDepartments().then(res => {
      setDepartments(res.data.data.map(d => ({ value: d._id, label: d.name })));
    }).catch(console.error);
    
    getCourses().then(res => {
      setCourses(res.data.data.map(c => ({ value: c._id, label: `${c.code} - ${c.name}` })));
    }).catch(console.error);
  }, []);

  return (
    <CrudPage
      title="Users Management"
      itemName="User"
      fetchFn={getUsers}
      createFn={() => Promise.reject({ response: { data: { message: 'Create users via public registration or specific role creation' } } })}
      updateFn={updateUser}
      deleteFn={deleteUser}
      columns={[
        { key: 'enrollmentNo', label: 'Enrollment No', render: (item) => item.enrollmentNo ? <span className="font-mono text-xs badge badge-primary">{item.enrollmentNo}</span> : '—' },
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
    />
  );
};

export default Users;
