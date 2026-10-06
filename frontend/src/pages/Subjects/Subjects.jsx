import { useState, useEffect } from 'react';
import CrudPage from '../../components/common/CrudPage';
import { getSubjects, createSubject, updateSubject, deleteSubject, getSemesters, getCourses, getDepartments, getFaculties } from '../../services/api';

const Subjects = () => {
  const [semesters, setSemesters] = useState([]);
  const [courses, setCourses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [faculties, setFaculties] = useState([]);

  useEffect(() => {
    Promise.all([
      getSemesters(),
      getCourses(),
      getDepartments(),
      getFaculties()
    ]).then(([semRes, courseRes, deptRes, facRes]) => {
      setSemesters(semRes.data.data.map(s => ({ value: s._id, label: `Sem ${s.number} (${s.year})` })));
      setCourses(courseRes.data.data.map(c => ({ value: c._id, label: `${c.name} (${c.code})` })));
      setDepartments(deptRes.data.data.map(d => ({ value: d._id, label: d.name })));
      setFaculties(facRes.data.data.map(f => ({ value: f._id, label: `${f.user.name} (${f.employeeId})` })));
    }).catch(console.error);
  }, []);

  return (
    <CrudPage
      title="Subjects"
      itemName="Subject"
      fetchFn={getSubjects}
      createFn={createSubject}
      updateFn={updateSubject}
      deleteFn={deleteSubject}
      columns={[
        { key: 'name', label: 'Name' },
        { key: 'code', label: 'Code', render: (item) => <span className="badge badge-primary">{item.code}</span> },
        { key: 'semester', label: 'Semester', render: (item) => item.semester?.number ? `Sem ${item.semester.number}` : '—' },
        { key: 'type', label: 'Type', render: (item) => (
          <span className={`badge ${item.type === 'lab' ? 'badge-success' : item.type === 'theory' ? 'badge-primary' : 'badge-warning'}`}>
            {item.type}
          </span>
        )},
        { key: 'credits', label: 'Credits' },
        { key: 'faculty', label: 'Faculty', render: (item) => item.faculty?.user?.name || 'Unassigned' }
      ]}
      formFields={[
        { name: 'name', label: 'Subject Name', type: 'text', required: true, placeholder: 'e.g., Data Structures' },
        { name: 'code', label: 'Subject Code', type: 'text', required: true, placeholder: 'e.g., CS301' },
        { name: 'department', label: 'Department', type: 'select', options: departments, required: true },
        { name: 'course', label: 'Course', type: 'select', options: courses, required: true },
        { name: 'semester', label: 'Semester', type: 'select', options: semesters, required: true },
        { name: 'type', label: 'Subject Type', type: 'select', required: true, options: [
          { value: 'theory', label: 'Theory' },
          { value: 'lab', label: 'Laboratory' },
          { value: 'elective', label: 'Elective' }
        ]},
        { name: 'credits', label: 'Credits', type: 'number', required: true, min: 1, max: 10 },
        { name: 'lectureHours', label: 'Lecture Hours / Week', type: 'number', defaultValue: 3, min: 0, max: 10 },
        { name: 'labHours', label: 'Lab Hours / Week', type: 'number', defaultValue: 0, min: 0, max: 10 },
        { name: 'faculty', label: 'Assigned Faculty', type: 'select', options: faculties },
        { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true }
      ]}
    />
  );
};

export default Subjects;
