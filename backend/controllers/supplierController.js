const Supplier = require('../models/Supplier');
const asyncHandler = require('../middleware/asyncHandler');

// Get all suppliers for a shop
exports.getSuppliers = asyncHandler(async (req, res) => {
  const { shop } = req.query;

  if (!shop) {
    return res.status(400).json({ 
      success: false, 
      message: 'Shop ID is required' 
    });
  }

  const suppliers = await Supplier.find({ shop }).sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    suppliers
  });
});

// Add a new supplier
exports.addSupplier = asyncHandler(async (req, res) => {
  const { shop, name, contactNumber, email, address, suppliesProducts } = req.body;

  if (!shop || !name) {
    return res.status(400).json({ 
      success: false, 
      message: 'Shop and supplier name are required' 
    });
  }

  const supplier = new Supplier({
    shop,
    name,
    contactNumber: contactNumber || null,
    email: email || null,
    address: address || null,
    suppliesProducts: suppliesProducts || [],
    isActive: true
  });

  await supplier.save();

  res.status(201).json({
    success: true,
    supplier
  });
});

// Update supplier
exports.updateSupplier = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, contactNumber, email, address, suppliesProducts, isActive } = req.body;

  const supplier = await Supplier.findByIdAndUpdate(
    id,
    { name, contactNumber, email, address, suppliesProducts, isActive },
    { new: true, runValidators: true }
  );

  if (!supplier) {
    return res.status(404).json({ 
      success: false, 
      message: 'Supplier not found' 
    });
  }

  res.status(200).json({
    success: true,
    supplier
  });
});

// Delete supplier
exports.deleteSupplier = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const supplier = await Supplier.findByIdAndDelete(id);

  if (!supplier) {
    return res.status(404).json({ 
      success: false, 
      message: 'Supplier not found' 
    });
  }

  res.status(200).json({
    success: true,
    message: 'Supplier deleted successfully'
  });
});
