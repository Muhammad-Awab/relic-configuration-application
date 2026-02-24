const mongoose = require('mongoose');

/**
 * ActivityLog — Records what each admin/shopkeeper does in the system.
 * Used by superadmin to see who is spending time on what.
 */
const ActivityLogSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true
        },
        shop: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Shop',
            required: true,
            index: true
        },
        // Which part of the app they used
        module: {
            type: String,
            enum: ['products', 'analytics', 'transactions', 'shopkeepers', 'overview', 'pos', 'settings'],
            required: true
        },
        // Human-readable action label
        action: {
            type: String,
            required: true,
            trim: true
        },
        // Seconds spent on this module in this session
        durationSeconds: {
            type: Number,
            default: 0,
            min: 0
        },
        timestamp: {
            type: Date,
            default: Date.now,
            index: true
        }
    },
    { timestamps: false }
);

ActivityLogSchema.index({ shop: 1, user: 1, timestamp: -1 });
ActivityLogSchema.index({ user: 1, module: 1 });

module.exports = mongoose.model('ActivityLog', ActivityLogSchema);
