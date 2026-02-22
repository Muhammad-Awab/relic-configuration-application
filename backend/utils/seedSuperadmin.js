const bcrypt = require('bcryptjs');
const User = require('../models/User');

const seedSuperadmin = async () => {
  try {
    // Check if superadmin already exists
    const existingSuperadmin = await User.findOne({ role: 'superadmin' });

    if (existingSuperadmin) {
      console.log('✅ Superadmin already exists:', existingSuperadmin.email);
      return;
    }

    // Create superadmin user
    const superadminData = {
      name: 'Super Admin',
      email: 'superadmin@inventory.com',
      password: 'superadmin123',
      role: 'superadmin'
    };

    // Hash password
    const salt = await bcrypt.genSalt(10);
    superadminData.password = await bcrypt.hash(superadminData.password, salt);

    // Create user
    const superadmin = await User.create(superadminData);
    console.log('✅ Superadmin created successfully');
    console.log('📧 Email: superadmin@inventory.com');
    console.log('🔐 Password: superadmin123');
    console.log('⚠️  Please change the password on first login!');
  } catch (error) {
    console.error('❌ Error seeding superadmin:', error.message);
  }
};

module.exports = seedSuperadmin;
