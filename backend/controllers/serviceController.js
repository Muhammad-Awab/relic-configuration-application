const Service = require('../models/Service');
const Item = require('../models/Item');

// ============ SERVICE CRUD OPERATIONS ============

// Create new service
exports.createService = async (req, res) => {
  try {
    const {
      shop,
      name,
      category,
      description,
      basePrice,
      variants,
      standardDuration,
      requiredItems,
      assignedStaff,
      maxConcurrentServices
    } = req.body;

    // Validation
    if (!shop || !name || !category || !basePrice || !standardDuration) {
      return res.status(400).json({
        message: 'Shop, name, category, base price, and duration are required'
      });
    }

    // Validate price
    if (basePrice < 0) {
      return res.status(400).json({
        message: 'Base price must be non-negative'
      });
    }

    const service = new Service({
      shop,
      name,
      category,
      description,
      basePrice,
      variants: variants || [],
      standardDuration,
      requiredItems: requiredItems || [],
      assignedStaff: assignedStaff || [],
      maxConcurrentServices: maxConcurrentServices || 1,
      isActive: true
    });

    await service.save();

    res.status(201).json({
      message: 'Service created successfully',
      service
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all services for a shop
exports.getServices = async (req, res) => {
  try {
    const { shop, category } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop ID is required' });
    }

    let filter = { shop, isActive: true };
    if (category) filter.category = category;

    const services = await Service.find(filter)
      .populate('requiredItems.item', 'name unit')
      .populate('assignedStaff', 'name email')
      .populate('shop', 'name')
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: services.length,
      services
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single service
exports.getService = async (req, res) => {
  try {
    const { id } = req.params;

    const service = await Service.findById(id)
      .populate('requiredItems.item', 'name unit stockQuantity costPrice')
      .populate('assignedStaff', 'name email phone')
      .populate('shop', 'name');

    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    res.status(200).json({ service });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update service
exports.updateService = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const service = await Service.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    ).populate('requiredItems.item', 'name unit')
      .populate('assignedStaff', 'name email');

    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    res.status(200).json({
      message: 'Service updated successfully',
      service
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete service
exports.deleteService = async (req, res) => {
  try {
    const service = await Service.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    res.status(200).json({
      message: 'Service deleted successfully',
      service
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ============ SERVICE VARIANTS ============

// Add service variant
exports.addVariant = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, price, duration } = req.body;

    if (!name || !price) {
      return res.status(400).json({
        message: 'Name and price are required'
      });
    }

    const service = await Service.findById(id);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    service.variants.push({
      name,
      price,
      duration: duration || service.standardDuration
    });

    await service.save();

    res.status(200).json({
      message: 'Variant added successfully',
      service
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Remove service variant
exports.removeVariant = async (req, res) => {
  try {
    const { id, variantIndex } = req.params;

    const service = await Service.findById(id);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    if (variantIndex < 0 || variantIndex >= service.variants.length) {
      return res.status(400).json({
        message: 'Invalid variant index'
      });
    }

    service.variants.splice(variantIndex, 1);
    await service.save();

    res.status(200).json({
      message: 'Variant removed successfully',
      service
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ============ SERVICE ASSIGNMENTS ============

// Add staff to service
exports.addStaff = async (req, res) => {
  try {
    const { id } = req.params;
    const { staffId } = req.body;

    if (!staffId) {
      return res.status(400).json({
        message: 'Staff ID is required'
      });
    }

    const service = await Service.findById(id);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    if (service.assignedStaff.includes(staffId)) {
      return res.status(400).json({
        message: 'Staff already assigned to this service'
      });
    }

    service.assignedStaff.push(staffId);
    await service.save();

    const updated = await Service.findById(id)
      .populate('assignedStaff', 'name email');

    res.status(200).json({
      message: 'Staff added successfully',
      service: updated
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Remove staff from service
exports.removeStaff = async (req, res) => {
  try {
    const { id } = req.params;
    const { staffId } = req.body;

    if (!staffId) {
      return res.status(400).json({
        message: 'Staff ID is required'
      });
    }

    const service = await Service.findById(id);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    service.assignedStaff = service.assignedStaff.filter(id => id.toString() !== staffId);
    await service.save();

    const updated = await Service.findById(id)
      .populate('assignedStaff', 'name email');

    res.status(200).json({
      message: 'Staff removed successfully',
      service: updated
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ============ SERVICE REQUIREMENTS ============

// Add required item to service
exports.addRequiredItem = async (req, res) => {
  try {
    const { id } = req.params;
    const { itemId, quantity, unit } = req.body;

    if (!itemId || !quantity) {
      return res.status(400).json({
        message: 'Item ID and quantity are required'
      });
    }

    const service = await Service.findById(id);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    const item = await Item.findById(itemId);
    if (!item) {
      return res.status(404).json({ message: 'Item not found' });
    }

    service.requiredItems.push({
      item: itemId,
      quantity,
      unit: unit || item.unit
    });

    await service.save();

    const updated = await Service.findById(id)
      .populate('requiredItems.item', 'name unit');

    res.status(200).json({
      message: 'Required item added successfully',
      service: updated
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Remove required item from service
exports.removeRequiredItem = async (req, res) => {
  try {
    const { id, itemIndex } = req.params;

    const service = await Service.findById(id);
    if (!service) {
      return res.status(404).json({ message: 'Service not found' });
    }

    if (itemIndex < 0 || itemIndex >= service.requiredItems.length) {
      return res.status(400).json({
        message: 'Invalid item index'
      });
    }

    service.requiredItems.splice(itemIndex, 1);
    await service.save();

    res.status(200).json({
      message: 'Required item removed successfully',
      service
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get service by category
exports.getServicesByCategory = async (req, res) => {
  try {
    const { shop, category } = req.query;

    if (!shop || !category) {
      return res.status(400).json({
        message: 'Shop and category are required'
      });
    }

    const services = await Service.find({
      shop,
      category,
      isActive: true
    }).populate('assignedStaff', 'name email')
      .sort({ name: 1 });

    res.status(200).json({
      count: services.length,
      services
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
