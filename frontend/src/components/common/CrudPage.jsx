import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import { HiOutlinePlus, HiOutlinePencil, HiOutlineTrash, HiOutlineSearch, HiOutlineX } from 'react-icons/hi';

/**
 * Reusable CRUD page component
 * @param {string} title - Page title
 * @param {function} fetchFn - API function to fetch items
 * @param {function} createFn - API function to create item
 * @param {function} updateFn - API function to update item (id, data)
 * @param {function} deleteFn - API function to delete item (id)
 * @param {Array} columns - Column definitions [{key, label, render?}]
 * @param {Array} formFields - Form field definitions [{name, label, type, options?, required?, placeholder?}]
 * @param {string} itemName - Singular name of item (e.g., "Department")
 * @param {function} extraRowActions - Function returning extra action buttons (item) => ReactNode
 * @param {ReactNode} extraFilters - Custom filter components placed in header
 * @param {function} filterFn - Optional filter predicate (item) => boolean
 * @param {function} sortFn - Optional sorting comparator (a, b) => number
 * @param {function} onColumnSort - Callback when a sortable column header is clicked
 * @param {object} sortState - Current sort state { key, order }
 */
const CrudPage = ({
  title,
  fetchFn,
  createFn,
  updateFn,
  deleteFn,
  columns,
  formFields,
  itemName,
  extraRowActions,
  extraFilters,
  filterFn,
  sortFn,
  onColumnSort,
  sortState
}) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [formData, setFormData] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const fetchItems = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchFn({ search });
      setItems(res.data.data || []);
    } catch (error) {
      toast.error(`Failed to fetch ${title.toLowerCase()}`);
    } finally {
      setLoading(false);
    }
  }, [fetchFn, search, title]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  // Process items through optional custom filters and sorters
  const displayedItems = useMemo(() => {
    let result = [...items];
    if (filterFn) {
      result = result.filter(filterFn);
    }
    if (sortFn) {
      result.sort(sortFn);
    }
    return result;
  }, [items, filterFn, sortFn]);

  const openCreateModal = () => {
    setEditItem(null);
    const defaults = {};
    formFields.forEach(f => { defaults[f.name] = f.defaultValue || ''; });
    setFormData(defaults);
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setEditItem(item);
    const data = {};
    formFields.forEach(f => {
      // Handle nested refs like department._id
      let value = item[f.name];
      if (value && typeof value === 'object' && value._id) {
        value = value._id;
      }
      data[f.name] = value ?? f.defaultValue ?? '';
    });
    setFormData(data);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditItem(null);
    setFormData({});
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : type === 'number' ? (value === '' ? '' : Number(value)) : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editItem) {
        await updateFn(editItem._id, formData);
        toast.success(`${itemName} updated successfully`);
      } else {
        await createFn(formData);
        toast.success(`${itemName} created successfully`);
      }
      closeModal();
      fetchItems();
    } catch (error) {
      toast.error(error.response?.data?.message || `Failed to save ${itemName.toLowerCase()}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteFn(id);
      toast.success(`${itemName} deleted successfully`);
      setDeleteConfirm(null);
      fetchItems();
    } catch (error) {
      toast.error(`Failed to delete ${itemName.toLowerCase()}`);
    }
  };

  return (
    <div>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-6"
      >
        <div>
          <h1 className="text-xl font-bold text-white">{title}</h1>
          <p className="text-dark-400 text-sm">
            {displayedItems.length} total {title.toLowerCase()}
            {displayedItems.length !== items.length ? ` (filtered from ${items.length})` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {extraFilters}

          <div className="relative">
            <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-500" />
            <input
              type="text"
              placeholder={`    Search ${title.toLowerCase()}...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="form-input pl-10 py-2 text-sm w-56"
            />
          </div>
          <button onClick={openCreateModal} className="btn-primary">
            <HiOutlinePlus className="w-4 h-4" /> Add {itemName}
          </button>
        </div>
      </motion.div>

      {/* Table */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-card p-6 overflow-x-auto"
      >
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="spinner" />
          </div>
        ) : displayedItems.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-dark-500 text-lg mb-2">No {title.toLowerCase()} found</p>
            <p className="text-dark-600 text-sm">
              {items.length > 0 ? 'Try clearing your active filters.' : `Click "Add ${itemName}" to create one`}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  {columns.map(col => (
                    <th
                      key={col.key}
                      onClick={() => col.sortable && onColumnSort && onColumnSort(col.key)}
                      className={col.sortable ? 'cursor-pointer select-none hover:text-white transition-colors' : ''}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        <span>{col.label}</span>
                        {col.sortable && (
                          <span className="text-xs text-primary-400 font-bold">
                            {sortState?.key === col.key
                              ? sortState.order === 'asc'
                                ? '↑'
                                : sortState.order === 'desc'
                                  ? '↓'
                                  : '⇅'
                              : <span className="text-dark-500 opacity-60">⇅</span>}
                          </span>
                        )}
                      </div>
                    </th>
                  ))}
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {displayedItems.map((item, idx) => (
                  <tr key={item._id}>
                    <td className="text-dark-500">{idx + 1}</td>
                    {columns.map(col => (
                      <td key={col.key}>
                        {col.render ? col.render(item) : (
                          typeof item[col.key] === 'object' && item[col.key]?.name
                            ? item[col.key].name
                            : typeof item[col.key] === 'boolean'
                              ? (item[col.key] ? <span className="badge badge-success">Active</span> : <span className="badge badge-danger">Inactive</span>)
                              : String(item[col.key] ?? '—')
                        )}
                      </td>
                    ))}
                    <td>
                      <div className="flex items-center gap-2">
                        <button onClick={() => openEditModal(item)} className="p-2 rounded-lg hover:bg-primary-600/10 text-dark-400 hover:text-primary-400 transition-colors" title="Edit">
                          <HiOutlinePencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => setDeleteConfirm(item._id)} className="p-2 rounded-lg hover:bg-red-500/10 text-dark-400 hover:text-red-400 transition-colors" title="Delete">
                          <HiOutlineTrash className="w-4 h-4" />
                        </button>
                        {extraRowActions && extraRowActions(item)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* Create/Edit Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="modal-overlay"
            onClick={(e) => e.target === e.currentTarget && closeModal()}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="modal-content"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-bold text-white">
                  {editItem ? `Edit ${itemName}` : `Add New ${itemName}`}
                </h2>
                <button onClick={closeModal} className="p-2 hover:bg-white/5 rounded-lg text-dark-400 hover:text-dark-200 transition-colors">
                  <HiOutlineX className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {formFields.map(field => (
                  <div key={field.name}>
                    <label className="form-label">{field.label} {field.required && <span className="text-red-400">*</span>}</label>
                    {field.type === 'select' ? (
                      <select
                        name={field.name}
                        value={formData[field.name] || ''}
                        onChange={handleChange}
                        className="form-input"
                        required={field.required}
                      >
                        <option value="">Select {field.label}</option>
                        {(field.options || []).map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    ) : field.type === 'textarea' ? (
                      <textarea
                        name={field.name}
                        value={formData[field.name] || ''}
                        onChange={handleChange}
                        className="form-input"
                        rows={3}
                        placeholder={field.placeholder || ''}
                        required={field.required}
                      />
                    ) : field.type === 'checkbox' ? (
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          name={field.name}
                          checked={formData[field.name] || false}
                          onChange={handleChange}
                          className="w-4 h-4 rounded border-dark-600 text-primary-600 focus:ring-primary-500"
                        />
                        <span className="text-sm text-dark-300">{field.placeholder || 'Enabled'}</span>
                      </label>
                    ) : (
                      <input
                        type={field.type || 'text'}
                        name={field.name}
                        value={formData[field.name] || ''}
                        onChange={handleChange}
                        className="form-input"
                        placeholder={field.placeholder || ''}
                        required={field.required}
                        min={field.min}
                        max={field.max}
                        step={field.step}
                      />
                    )}
                  </div>
                ))}

                <div className="flex gap-3 pt-2">
                  <button type="submit" disabled={submitting} className="btn-primary flex-1 justify-center">
                    {submitting ? (
                      <span className="flex items-center gap-2">
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Saving...
                      </span>
                    ) : editItem ? 'Update' : 'Create'}
                  </button>
                  <button type="button" onClick={closeModal} className="btn-secondary flex-1 justify-center">Cancel</button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation */}
      <AnimatePresence>
        {deleteConfirm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="modal-overlay">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} className="modal-content max-w-sm text-center">
              <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-red-500/15 flex items-center justify-center">
                <HiOutlineTrash className="w-7 h-7 text-red-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Delete {itemName}?</h3>
              <p className="text-dark-400 text-sm mb-6">This action cannot be undone.</p>
              <div className="flex gap-3">
                <button onClick={() => handleDelete(deleteConfirm)} className="btn-danger flex-1 justify-center">Delete</button>
                <button onClick={() => setDeleteConfirm(null)} className="btn-secondary flex-1 justify-center">Cancel</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CrudPage;
