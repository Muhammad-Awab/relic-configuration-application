const User = require('../models/User');
const Shop = require('../models/Shop');
const Transaction = require('../models/Transaction');
const ActivityLog = require('../models/ActivityLog');

// ─── ACTIVITY TRACKING ───────────────────────────────────────────────────────

// POST /superadmin/activity — called by frontend to log a page/module visit
exports.logActivity = async (req, res) => {
    try {
        const { shopId, module, action, durationSeconds } = req.body;

        if (!shopId || !module || !action) {
            return res.status(400).json({ message: 'shopId, module, and action are required' });
        }

        const log = new ActivityLog({
            user: req.user.id,
            shop: shopId,
            module,
            action,
            durationSeconds: durationSeconds || 0
        });

        await log.save();
        res.status(201).json({ message: 'Activity logged' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// GET /superadmin/analytics — overview: shops over time, activity by admin
exports.getSystemAnalytics = async (req, res) => {
    try {
        const mongoose = require('mongoose');
        const superadminId = new mongoose.Types.ObjectId(req.user.id);

        // 1. Shops created per month (last 12 months)
        const shopsOverTime = await Shop.aggregate([
            { $match: { superadmin: superadminId } },
            {
                $group: {
                    _id: {
                        year: { $year: '$createdAt' },
                        month: { $month: '$createdAt' }
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } },
            { $limit: 12 }
        ]);

        // 2. Business type distribution
        const businessTypeDistribution = await Shop.aggregate([
            { $match: { superadmin: superadminId } },
            { $group: { _id: '$businessType', count: { $sum: 1 } } }
        ]);

        // 3. Active vs Inactive shops
        const shopStatusSummary = await Shop.aggregate([
            { $match: { superadmin: superadminId } },
            { $group: { _id: '$isActive', count: { $sum: 1 } } }
        ]);

        // 4. Total shops, users
        const totalShops = await Shop.countDocuments({ superadmin: superadminId });
        const totalAdmins = await User.countDocuments({ superadminId: superadminId, role: 'admin' });
        const totalShopkeepers = await User.countDocuments({ superadminId: superadminId, role: 'shopkeeper' });

        res.status(200).json({
            shopsOverTime,
            businessTypeDistribution,
            shopStatusSummary,
            summary: { totalShops, totalAdmins, totalShopkeepers }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// GET /superadmin/activity-report — which admin uses which features most
exports.getActivityReport = async (req, res) => {
    try {
        // Time spent per user per module
        const activityByUser = await ActivityLog.aggregate([
            {
                $group: {
                    _id: { user: '$user', module: '$module' },
                    totalSeconds: { $sum: '$durationSeconds' },
                    visits: { $sum: 1 }
                }
            },
            { $sort: { totalSeconds: -1 } },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id.user',
                    foreignField: '_id',
                    as: 'userInfo'
                }
            },
            {
                $project: {
                    module: '$_id.module',
                    totalSeconds: 1,
                    visits: 1,
                    userName: { $arrayElemAt: ['$userInfo.name', 0] },
                    userEmail: { $arrayElemAt: ['$userInfo.email', 0] },
                    userRole: { $arrayElemAt: ['$userInfo.role', 0] }
                }
            }
        ]);

        // Most active users overall
        const mostActiveUsers = await ActivityLog.aggregate([
            {
                $group: {
                    _id: '$user',
                    totalSeconds: { $sum: '$durationSeconds' },
                    totalVisits: { $sum: 1 }
                }
            },
            { $sort: { totalSeconds: -1 } },
            { $limit: 10 },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'userInfo'
                }
            },
            {
                $project: {
                    totalSeconds: 1,
                    totalVisits: 1,
                    name: { $arrayElemAt: ['$userInfo.name', 0] },
                    email: { $arrayElemAt: ['$userInfo.email', 0] },
                    role: { $arrayElemAt: ['$userInfo.role', 0] }
                }
            }
        ]);

        // Most used modules overall
        const moduleUsage = await ActivityLog.aggregate([
            {
                $group: {
                    _id: '$module',
                    totalSeconds: { $sum: '$durationSeconds' },
                    totalVisits: { $sum: 1 }
                }
            },
            { $sort: { totalSeconds: -1 } }
        ]);

        res.status(200).json({ activityByUser, mostActiveUsers, moduleUsage });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
