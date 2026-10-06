import { useState, useEffect } from 'react';
import CrudPage from '../../components/common/CrudPage';
import { getLaboratories, createLaboratory, updateLaboratory, deleteLaboratory, getDepartments } from '../../services/api';

const Laboratories = () => {
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    getDepartments().then(res => {
      setDepartments(res.data.data.map(d => ({ value: d._id, label: d.name })));
    }).catch(console.error);
  }, []);

  return (
    <CrudPage
      title="Laboratories"
      itemName="Laboratory"
      fetchFn={getLaboratories}
      createFn={createLaboratory}
      updateFn={updateLaboratory}
      deleteFn={deleteLaboratory}
      columns={[
        { key: 'name', label: 'Lab Name', render: (item) => <span className="font-semibold text-white">{item.name}</span> },
        { key: 'department', label: 'Department', render: (item) => item.department?.name || '—' },
        { key: 'labType', label: 'Type', render: (item) => <span className="capitalize">{item.labType}</span> },
        { key: 'capacity', label: 'Capacity' },
        { key: 'isAvailable', label: 'Status', render: (item) => (
          item.isAvailable ? <span className="badge badge-success">Available</span> : <span className="badge badge-danger">Unavailable</span>
        )}
      ]}
      formFields={[
        { name: 'name', label: 'Laboratory Name', type: 'text', required: true, placeholder: 'e.g., Computer Center 1' },
        { name: 'department', label: 'Department', type: 'select', options: departments },
        { name: 'building', label: 'Building', type: 'text', placeholder: 'e.g., IT Block' },
        { name: 'floor', label: 'Floor', type: 'number', defaultValue: 0 },
        { name: 'capacity', label: 'Capacity (Stations)', type: 'number', required: true, min: 1 },
        { name: 'labType', label: 'Lab Type', type: 'select', defaultValue: 'general', options: [
          { value: 'computer', label: 'Computer Lab' },
          { value: 'electronics', label: 'Electronics Lab' },
          { value: 'mechanical', label: 'Mechanical Lab' },
          { value: 'chemistry', label: 'Chemistry Lab' },
          { value: 'physics', label: 'Physics Lab' },
          { value: 'biology', label: 'Biology Lab' },
          { value: 'general', label: 'General Purpose Lab' }
        ]},
        { name: 'isAvailable', label: 'Available for Scheduling', type: 'checkbox', defaultValue: true }
      ]}
    />
  );
};

export default Laboratories;
