import CrudPage from '../../components/common/CrudPage';
import { getDepartments, createDepartment, updateDepartment, deleteDepartment } from '../../services/api';

const Departments = () => (
  <CrudPage
    title="Departments"
    itemName="Department"
    fetchFn={getDepartments}
    createFn={createDepartment}
    updateFn={updateDepartment}
    deleteFn={deleteDepartment}
    columns={[
      { key: 'name', label: 'Name' },
      { key: 'code', label: 'Code', render: (item) => <span className="badge badge-primary">{item.code}</span> },
      { key: 'hodName', label: 'HOD' },
      { key: 'isActive', label: 'Status' }
    ]}
    formFields={[
      { name: 'name', label: 'Department Name', type: 'text', required: true, placeholder: 'e.g., Computer Science' },
      { name: 'code', label: 'Code', type: 'text', required: true, placeholder: 'e.g., CSE' },
      { name: 'hodName', label: 'HOD Name', type: 'text', placeholder: 'e.g., Dr. John Doe' },
      { name: 'description', label: 'Description', type: 'textarea', placeholder: 'Brief description...' },
      { name: 'isActive', label: 'Active', type: 'checkbox', defaultValue: true, placeholder: 'Department is active' }
    ]}
  />
);

export default Departments;
