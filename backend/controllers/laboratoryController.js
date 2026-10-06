const Laboratory = require('../models/Laboratory');

exports.getLaboratories = async (req, res) => {
  try {
    const { search, department, labType, isAvailable } = req.query;
    let query = {};
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { building: { $regex: search, $options: 'i' } }
      ];
    }
    if (department) query.department = department;
    if (labType) query.labType = labType;
    if (isAvailable !== undefined) query.isAvailable = isAvailable === 'true';

    const laboratories = await Laboratory.find(query)
      .populate('department', 'name code')
      .sort({ name: 1 });
    res.json({ success: true, count: laboratories.length, data: laboratories });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getLaboratory = async (req, res) => {
  try {
    const laboratory = await Laboratory.findById(req.params.id).populate('department', 'name code');
    if (!laboratory) return res.status(404).json({ success: false, message: 'Laboratory not found' });
    res.json({ success: true, data: laboratory });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createLaboratory = async (req, res) => {
  try {
    const laboratory = await Laboratory.create(req.body);
    const populated = await Laboratory.findById(laboratory._id).populate('department', 'name code');
    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    if (error.code === 11000) return res.status(400).json({ success: false, message: 'Laboratory name already exists' });
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateLaboratory = async (req, res) => {
  try {
    const laboratory = await Laboratory.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
      .populate('department', 'name code');
    if (!laboratory) return res.status(404).json({ success: false, message: 'Laboratory not found' });
    res.json({ success: true, data: laboratory });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteLaboratory = async (req, res) => {
  try {
    const laboratory = await Laboratory.findByIdAndDelete(req.params.id);
    if (!laboratory) return res.status(404).json({ success: false, message: 'Laboratory not found' });
    res.json({ success: true, message: 'Laboratory deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
