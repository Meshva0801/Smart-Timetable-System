import { useState, useEffect } from 'react';
import CrudPage from '../../components/common/CrudPage';
import { getSemesters, createSemester, updateSemester, deleteSemester, getCourses } from '../../services/api';

const Semesters = () => {
  const [courses, setCourses] = useState([]);

  useEffect(() => {
    getCourses().then(res => {
      setCourses(res.data.data.map(c => ({ value: c._id, label: `${c.name} (${c.code})` })));
    }).catch(console.error);
  }, []);

  return (
    <CrudPage
      title="Semesters"
      itemName="Semester"
      fetchFn={getSemesters}
      createFn={createSemester}
      updateFn={updateSemester}
      deleteFn={deleteSemester}
      columns={[
        { key: 'number', label: 'Semester No', render: (item) => <span className="badge badge-primary">Semester {item.number}</span> },
        { key: 'course', label: 'Course' },
        { key: 'year', label: 'Academic Year' },
        { key: 'startDate', label: 'Start Date', render: (item) => item.startDate ? new Date(item.startDate).toLocaleDateString() : '—' },
        { key: 'isActive', label: 'Status' }
      ]}
      formFields={[
        { name: 'number', label: 'Semester Number', type: 'number', required: true, min: 1, max: 12 },
        { name: 'course', label: 'Course', type: 'select', options: courses, required: true },
        { name: 'year', label: 'Academic Year', type: 'text', required: true, placeholder: 'e.g., 2024-2025' },
        { name: 'startDate', label: 'Start Date', type: 'date' },
        { name: 'endDate', label: 'End Date', type: 'date' },
        { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true }
      ]}
    />
  );
};

export default Semesters;
