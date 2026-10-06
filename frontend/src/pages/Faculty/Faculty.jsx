import { useState, useEffect } from 'react';
import CrudPage from '../../components/common/CrudPage';
import { getFaculties, createFaculty, updateFaculty, deleteFaculty, getDepartments } from '../../services/api';

const Faculty = () => {
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    getDepartments().then(res => {
      setDepartments(res.data.data.map(d => ({ value: d._id, label: d.name })));
    }).catch(console.error);
  }, []);

  return (
    <CrudPage
      title="Faculty"
      itemName="Faculty Member"
      fetchFn={getFaculties}
      createFn={createFaculty}
      updateFn={updateFaculty}
      deleteFn={deleteFaculty}
      columns={[
        { key: 'user', label: 'Name', render: (item) => item.user?.name || '—' },
        { key: 'employeeId', label: 'Emp ID', render: (item) => <span className="badge badge-primary">{item.employeeId}</span> },
        { key: 'department', label: 'Department', render: (item) => item.department?.name || '—' },
        { key: 'designation', label: 'Designation' },
        { key: 'user', label: 'Email', render: (item) => item.user?.email || '—' },
        { key: 'isActive', label: 'Status' }
      ]}
      formFields={[
        { name: 'name', label: 'Full Name', type: 'text', required: true, placeholder: 'e.g., Dr. Jane Smith' },
        { name: 'email', label: 'Email Address', type: 'email', required: true, placeholder: 'Will be used for login' },
        { name: 'employeeId', label: 'Employee ID', type: 'text', required: true, placeholder: 'e.g., EMP001' },
        { name: 'department', label: 'Department', type: 'select', options: departments, required: true },
        { name: 'designation', label: 'Designation', type: 'select', required: true, options: [
          { value: 'Professor', label: 'Professor' },
          { value: 'Associate Professor', label: 'Associate Professor' },
          { value: 'Assistant Professor', label: 'Assistant Professor' },
          { value: 'Lecturer', label: 'Lecturer' },
          { value: 'Lab Assistant', label: 'Lab Assistant' },
          { value: 'HOD', label: 'Head of Department (HOD)' }
        ]},
        { name: 'specialization', label: 'Specialization', type: 'text', placeholder: 'e.g., Artificial Intelligence' },
        { name: 'qualification', label: 'Qualification', type: 'text', placeholder: 'e.g., Ph.D.' },
        { name: 'phone', label: 'Phone Number', type: 'text', placeholder: 'e.g., +1234567890' },
        { name: 'maxHoursPerDay', label: 'Max Hours / Day', type: 'number', defaultValue: 6, min: 1, max: 8 },
        { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true }
      ]}
    />
  );
};

export default Faculty;
