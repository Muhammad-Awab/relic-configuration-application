const mongoose = require('mongoose');

// Helper to safely convert string to ObjectId
const toObjectId = (id) => {
  if (!id) return null;
  if (mongoose.Types.ObjectId.isValid(id)) {
    return new mongoose.Types.ObjectId(id);
  }
  return null;
};

// Helper for pagination
const getPaginationParams = (page, limit) => {
  const pageNum = parseInt(page) || 1;
  const limitNum = Math.min(parseInt(limit) || 20, 100); // Max 100 items
  const skip = (pageNum - 1) * limitNum;
  
  return {
    page: pageNum,
    limit: limitNum,
    skip
  };
};

// Helper to build pagination response
const buildPaginationResponse = (data, page, limit, total) => {
  const totalPages = Math.ceil(total / limit);
  
  return {
    data,
    pagination: {
      currentPage: page,
      totalPages,
      totalItems: total,
      itemsPerPage: limit,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1
    }
  };
};

// Helper to build date range filter
const buildDateRangeFilter = (startDate, endDate) => {
  const filter = {};
  
  if (startDate) {
    filter.$gte = new Date(startDate);
  }
  
  if (endDate) {
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    filter.$lte = end;
  }
  
  return Object.keys(filter).length > 0 ? filter : null;
};

// Helper to validate array of IDs
const validateObjectIds = (ids) => {
  if (!Array.isArray(ids)) return false;
  return ids.every(id => mongoose.Types.ObjectId.isValid(id));
};

// Helper to perform bulk operations with error handling
const performBulkOperation = async (Model, operations) => {
  try {
    const result = await Model.bulkWrite(operations, { ordered: false });
    return {
      success: true,
      result
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
      writeErrors: error.writeErrors || []
    };
  }
};

// Helper to aggregate with error handling and timeout
const aggregateWithTimeout = async (Model, pipeline, timeoutMs = 5000) => {
  try {
    const result = await Model.aggregate(pipeline).maxTimeMS(timeoutMs);
    return result;
  } catch (error) {
    if (error.code === 50) { // MaxTimeMSExpired
      throw new Error('Query timeout: operation took too long');
    }
    throw error;
  }
};

// Helper for safe lean queries
const findWithLean = async (Model, filter, projection = null, options = {}) => {
  let query = Model.find(filter).lean();
  
  if (projection) {
    query = query.select(projection);
  }
  
  if (options.sort) {
    query = query.sort(options.sort);
  }
  
  if (options.limit) {
    query = query.limit(options.limit);
  }
  
  if (options.skip) {
    query = query.skip(options.skip);
  }
  
  return await query.exec();
};

// Helper to sanitize object for database (remove undefined/null values)
const sanitizeObject = (obj) => {
  const sanitized = {};
  
  for (const key in obj) {
    if (obj[key] !== undefined && obj[key] !== null) {
      sanitized[key] = obj[key];
    }
  }
  
  return sanitized;
};

module.exports = {
  toObjectId,
  getPaginationParams,
  buildPaginationResponse,
  buildDateRangeFilter,
  validateObjectIds,
  performBulkOperation,
  aggregateWithTimeout,
  findWithLean,
  sanitizeObject
};
