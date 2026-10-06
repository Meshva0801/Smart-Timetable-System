import CrudPage from '../../components/common/CrudPage';
import { getClassrooms, createClassroom, updateClassroom, deleteClassroom } from '../../services/api';

const Classrooms = () => (
  <CrudPage
    title="Classrooms"
    itemName="Classroom"
    fetchFn={getClassrooms}
    createFn={createClassroom}
    updateFn={updateClassroom}
    deleteFn={deleteClassroom}
    columns={[
      { key: 'name', label: 'Room Name', render: (item) => <span className="font-semibold text-white">{item.name}</span> },
      { key: 'building', label: 'Building' },
      { key: 'floor', label: 'Floor' },
      { key: 'capacity', label: 'Capacity' },
      { key: 'type', label: 'Type', render: (item) => <span className="capitalize">{item.type}</span> },
      { key: 'isAvailable', label: 'Status', render: (item) => (
        item.isAvailable ? <span className="badge badge-success">Available</span> : <span className="badge badge-danger">Unavailable</span>
      )}
    ]}
    formFields={[
      { name: 'name', label: 'Room Name / Number', type: 'text', required: true, placeholder: 'e.g., Room 101' },
      { name: 'building', label: 'Building', type: 'text', placeholder: 'e.g., Main Block' },
      { name: 'floor', label: 'Floor', type: 'number', defaultValue: 0 },
      { name: 'capacity', label: 'Seating Capacity', type: 'number', required: true, min: 1 },
      { name: 'type', label: 'Room Type', type: 'select', defaultValue: 'lecture', options: [
        { value: 'lecture', label: 'Lecture Hall' },
        { value: 'seminar', label: 'Seminar Room' },
        { value: 'auditorium', label: 'Auditorium' },
        { value: 'tutorial', label: 'Tutorial Room' }
      ]},
      { name: 'isAvailable', label: 'Available for Scheduling', type: 'checkbox', defaultValue: true }
    ]}
  />
);

export default Classrooms;
