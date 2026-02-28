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

        console.log(`[SUPERADMIN ANALYTICS] Fetching data for superadmin ${superadminId}`);

        // Use Promise.allSettled for better error handling
        const [shopsOverTimeRes, businessTypeDistRes, shopStatusRes, countsRes] = await Promise.allSettled([
            // 1. Shops created per month (last 12 months)
            Shop.aggregate([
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
            ]).maxTimeMS(10000),

            // 2. Business type distribution
            Shop.aggregate([
                { $match: { superadmin: superadminId } },
                { $group: { _id: '$businessType', count: { $sum: 1 } } }
            ]).maxTimeMS(10000),

            // 3. Active vs Inactive shops
            Shop.aggregate([
                { $match: { superadmin: superadminId } },
                { $group: { _id: '$isActive', count: { $sum: 1 } } }
            ]).maxTimeMS(10000),

            // 4. Total shops, users
            (async () => {
                const totalShops = await Shop.countDocuments({ superadmin: superadminId });
                const totalAdmins = await User.countDocuments({ superadminId: superadminId, role: 'admin' });
                const totalShopkeepers = await User.countDocuments({ superadminId: superadminId, role: 'shopkeeper' });
                return { totalShops, totalAdmins, totalShopkeepers };
            })()
        ]);

        // Extract results
        const shopsOverTime = shopsOverTimeRes.status === 'fulfilled' ? shopsOverTimeRes.value : [];
        const businessTypeDistribution = businessTypeDistRes.status === 'fulfilled' ? businessTypeDistRes.value : [];
        const shopStatusSummary = shopStatusRes.status === 'fulfilled' ? shopStatusRes.value : [];
        const summary = countsRes.status === 'fulfilled' ? countsRes.value : { totalShops: 0, totalAdmins: 0, totalShopkeepers: 0 };

        // Log any failures
        if (shopsOverTimeRes.status === 'rejected') {
            console.error('[SUPERADMIN ANALYTICS] Shops over time query failed:', shopsOverTimeRes.reason?.message);
        }
        if (businessTypeDistRes.status === 'rejected') {
            console.error('[SUPERADMIN ANALYTICS] Business type distribution query failed:', businessTypeDistRes.reason?.message);
        }
        if (shopStatusRes.status === 'rejected') {
            console.error('[SUPERADMIN ANALYTICS] Shop status query failed:', shopStatusRes.reason?.message);
        }
        if (countsRes.status === 'rejected') {
            console.error('[SUPERADMIN ANALYTICS] Counts query failed:', countsRes.reason?.message);
        }

        console.log(`[SUPERADMIN ANALYTICS] Results: shops=${summary.totalShops}, admins=${summary.totalAdmins}, shopkeepers=${summary.totalShopkeepers}`);

        res.status(200).json({
            shopsOverTime: shopsOverTime || [],
            businessTypeDistribution: businessTypeDistribution || [],
            shopStatusSummary: shopStatusSummary || [],
            summary: summary || { totalShops: 0, totalAdmins: 0, totalShopkeepers: 0 }
        });
    } catch (error) {
        console.error('[SUPERADMIN ANALYTICS] System analytics error:', error.message, error.stack);
        res.status(500).json({ message: error.message });
    }
};

// GET /superadmin/activity-report — which admin uses which features most
exports.getActivityReport = async (req, res) => {
    try {
        console.log('[SUPERADMIN ANALYTICS] Fetching activity report');

        // Use Promise.allSettled for better error handling
        const [activityByUserRes, mostActiveUsersRes, moduleUsageRes] = await Promise.allSettled([
            // Time spent per user per module
            ActivityLog.aggregate([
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
            ]).maxTimeMS(10000),

            // Most active users overall
            ActivityLog.aggregate([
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
            ]).maxTimeMS(10000),

            // Most used modules overall
            ActivityLog.aggregate([
                {
                    $group: {
                        _id: '$module',
                        totalSeconds: { $sum: '$durationSeconds' },
                        totalVisits: { $sum: 1 }
                    }
                },
                { $sort: { totalSeconds: -1 } }
            ]).maxTimeMS(10000)
        ]);

        // Extract results
        const activityByUser = activityByUserRes.status === 'fulfilled' ? activityByUserRes.value : [];
        const mostActiveUsers = mostActiveUsersRes.status === 'fulfilled' ? mostActiveUsersRes.value : [];
        const moduleUsage = moduleUsageRes.status === 'fulfilled' ? moduleUsageRes.value : [];

        // Log any failures
        if (activityByUserRes.status === 'rejected') {
            console.error('[SUPERADMIN ANALYTICS] Activity by user query failed:', activityByUserRes.reason?.message);
        }
        if (mostActiveUsersRes.status === 'rejected') {
            console.error('[SUPERADMIN ANALYTICS] Most active users query failed:', mostActiveUsersRes.reason?.message);
        }
        if (moduleUsageRes.status === 'rejected') {
            console.error('[SUPERADMIN ANALYTICS] Module usage query failed:', moduleUsageRes.reason?.message);
        }

        console.log(`[SUPERADMIN ANALYTICS] Activity results: users=${activityByUser.length}, active=${mostActiveUsers.length}, modules=${moduleUsage.length}`);

        res.status(200).json({ 
            activityByUser: activityByUser || [], 
            mostActiveUsers: mostActiveUsers || [], 
            moduleUsage: moduleUsage || [] 
        });
    } catch (error) {
        console.error('[SUPERADMIN ANALYTICS] Activity report error:', error.message, error.stack);
        res.status(500).json({ message: error.message });
    }
};
