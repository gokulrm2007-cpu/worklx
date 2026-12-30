'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. users
    await queryInterface.createTable('users', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      full_name: { type: Sequelize.STRING(120), allowNull: false },
      email: { type: Sequelize.STRING(190), allowNull: false, unique: true },
      phone: { type: Sequelize.STRING(25), allowNull: true },
      password_hash: { type: Sequelize.STRING(255), allowNull: false },
      role: { type: Sequelize.ENUM('seeker', 'worker', 'admin'), allowNull: false, defaultValue: 'seeker' },
      avatar_url: { type: Sequelize.STRING(500), allowNull: true },
      city: { type: Sequelize.STRING(100), allowNull: true },
      address: { type: Sequelize.STRING(500), allowNull: true },
      is_email_verified: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      is_suspended: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      suspension_reason: { type: Sequelize.STRING(300), allowNull: true },
      token_version: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      last_login_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('users', ['role']);
    await queryInterface.addIndex('users', ['city']);

    // 2. service_categories
    await queryInterface.createTable('service_categories', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      name: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      slug: { type: Sequelize.STRING(120), allowNull: false, unique: true },
      description: { type: Sequelize.TEXT, allowNull: true },
      icon: { type: Sequelize.STRING(255), allowNull: true, defaultValue: 'Wrench' },
      base_rate: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 350.0 },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    // 3. worker_profiles
    await queryInterface.createTable('worker_profiles', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        unique: true,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
      },
      category_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'service_categories', key: 'id' },
        onDelete: 'RESTRICT',
      },
      headline: { type: Sequelize.STRING(160), allowNull: true },
      bio: { type: Sequelize.TEXT, allowNull: true },
      skills: { type: Sequelize.JSON, allowNull: false },
      experience_years: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      hourly_rate: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 400.0 },
      city: { type: Sequelize.STRING(100), allowNull: false },
      address: { type: Sequelize.STRING(500), allowNull: false },
      latitude: { type: Sequelize.DECIMAL(10, 7), allowNull: true },
      longitude: { type: Sequelize.DECIMAL(10, 7), allowNull: true },
      is_available: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      approval_status: {
        type: Sequelize.ENUM('pending', 'approved', 'rejected', 'suspended'),
        allowNull: false,
        defaultValue: 'pending',
      },
      is_verified: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      verification_notes: { type: Sequelize.TEXT, allowNull: true },
      approved_at: { type: Sequelize.DATE, allowNull: true },
      avg_rating: { type: Sequelize.DECIMAL(3, 2), allowNull: false, defaultValue: 0.0 },
      total_reviews: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      completed_jobs: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 0 },
      total_earnings: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0.0 },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('worker_profiles', ['city']);
    await queryInterface.addIndex('worker_profiles', ['approval_status', 'is_available']);
    await queryInterface.addIndex('worker_profiles', ['hourly_rate']);
    await queryInterface.addIndex('worker_profiles', ['avg_rating']);

    // 4. worker_services
    await queryInterface.createTable('worker_services', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      worker_profile_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'worker_profiles', key: 'id' },
        onDelete: 'CASCADE',
      },
      category_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'service_categories', key: 'id' },
        onDelete: 'RESTRICT',
      },
      title: { type: Sequelize.STRING(140), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      price: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      pricing_type: { type: Sequelize.ENUM('hourly', 'fixed'), allowNull: false, defaultValue: 'hourly' },
      duration_minutes: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false, defaultValue: 60 },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    // 5. bookings
    await queryInterface.createTable('bookings', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      booking_code: { type: Sequelize.STRING(32), allowNull: false, unique: true },
      seeker_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'RESTRICT',
      },
      worker_profile_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'worker_profiles', key: 'id' },
        onDelete: 'RESTRICT',
      },
      worker_user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'RESTRICT',
      },
      category_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'service_categories', key: 'id' },
        onDelete: 'RESTRICT',
      },
      service_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'worker_services', key: 'id' },
        onDelete: 'SET NULL',
      },
      service_title: { type: Sequelize.STRING(160), allowNull: false },
      booking_date: { type: Sequelize.DATEONLY, allowNull: false },
      start_time: { type: Sequelize.STRING(10), allowNull: false },
      end_time: { type: Sequelize.STRING(10), allowNull: false },
      duration_hours: { type: Sequelize.DECIMAL(5, 2), allowNull: false, defaultValue: 2.0 },
      service_address: { type: Sequelize.STRING(500), allowNull: false },
      latitude: { type: Sequelize.DECIMAL(10, 7), allowNull: true },
      longitude: { type: Sequelize.DECIMAL(10, 7), allowNull: true },
      instructions: { type: Sequelize.TEXT, allowNull: true },
      hourly_rate: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      subtotal: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      service_fee: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0.0 },
      platform_commission: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0.0 },
      total_amount: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      status: {
        type: Sequelize.ENUM('Pending', 'Accepted', 'Rejected', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'),
        allowNull: false,
        defaultValue: 'Pending',
      },
      payment_status: {
        type: Sequelize.ENUM('unpaid', 'pending', 'paid', 'failed', 'refunded'),
        allowNull: false,
        defaultValue: 'unpaid',
      },
      cancelled_by: { type: Sequelize.INTEGER.UNSIGNED, allowNull: true },
      cancellation_reason: { type: Sequelize.STRING(300), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('bookings', ['worker_profile_id', 'booking_date']);
    await queryInterface.addIndex('bookings', ['status']);

    // 6. booking_status_history
    await queryInterface.createTable('booking_status_history', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      booking_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'bookings', key: 'id' },
        onDelete: 'CASCADE',
      },
      from_status: { type: Sequelize.STRING(40), allowNull: true },
      to_status: { type: Sequelize.STRING(40), allowNull: false },
      changed_by: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onDelete: 'SET NULL',
      },
      note: { type: Sequelize.STRING(400), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    // 7. payments
    await queryInterface.createTable('payments', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      booking_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'bookings', key: 'id' },
        onDelete: 'CASCADE',
      },
      seeker_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'RESTRICT',
      },
      worker_user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'RESTRICT',
      },
      amount: { type: Sequelize.DECIMAL(10, 2), allowNull: false },
      currency: { type: Sequelize.STRING(10), allowNull: false, defaultValue: 'INR' },
      platform_fee: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0.0 },
      worker_payout: { type: Sequelize.DECIMAL(10, 2), allowNull: false, defaultValue: 0.0 },
      payment_mode: { type: Sequelize.ENUM('razorpay', 'mock_test'), allowNull: false, defaultValue: 'mock_test' },
      payment_method: {
        type: Sequelize.ENUM('razorpay', 'upi', 'debit_card', 'credit_card', 'net_banking', 'test_mode'),
        allowNull: false,
        defaultValue: 'razorpay',
      },
      razorpay_order_id: { type: Sequelize.STRING(100), allowNull: true },
      razorpay_payment_id: { type: Sequelize.STRING(100), allowNull: true },
      razorpay_signature: { type: Sequelize.STRING(255), allowNull: true },
      transaction_id: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      status: {
        type: Sequelize.ENUM('created', 'pending', 'paid', 'failed', 'refunded'),
        allowNull: false,
        defaultValue: 'created',
      },
      failure_reason: { type: Sequelize.STRING(400), allowNull: true },
      refund_id: { type: Sequelize.STRING(100), allowNull: true },
      refund_reason: { type: Sequelize.STRING(400), allowNull: true },
      refunded_at: { type: Sequelize.DATE, allowNull: true },
      metadata: { type: Sequelize.JSON, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    // 8. reviews
    await queryInterface.createTable('reviews', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      booking_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        unique: true,
        references: { model: 'bookings', key: 'id' },
        onDelete: 'CASCADE',
      },
      seeker_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'RESTRICT',
      },
      worker_profile_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'worker_profiles', key: 'id' },
        onDelete: 'CASCADE',
      },
      worker_user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'RESTRICT',
      },
      rating: { type: Sequelize.INTEGER.UNSIGNED, allowNull: false },
      comment: { type: Sequelize.TEXT, allowNull: true },
      is_flagged: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      is_hidden: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      admin_note: { type: Sequelize.STRING(400), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    // 9. conversations
    await queryInterface.createTable('conversations', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      booking_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        unique: true,
        references: { model: 'bookings', key: 'id' },
        onDelete: 'SET NULL',
      },
      seeker_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
      },
      worker_user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
      },
      last_message_at: { type: Sequelize.DATE, allowNull: true },
      last_message_preview: { type: Sequelize.STRING(255), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    // 10. messages
    await queryInterface.createTable('messages', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      conversation_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'conversations', key: 'id' },
        onDelete: 'CASCADE',
      },
      sender_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
      },
      receiver_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
      },
      body: { type: Sequelize.TEXT, allowNull: false },
      message_type: {
        type: Sequelize.ENUM('text', 'quick_reply', 'system'),
        allowNull: false,
        defaultValue: 'text',
      },
      is_read: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      read_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('messages', ['conversation_id', 'created_at']);

    // 11. notifications
    await queryInterface.createTable('notifications', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
      },
      type: { type: Sequelize.STRING(60), allowNull: false, defaultValue: 'general' },
      title: { type: Sequelize.STRING(160), allowNull: false },
      message: { type: Sequelize.TEXT, allowNull: false },
      data: { type: Sequelize.JSON, allowNull: true },
      link: { type: Sequelize.STRING(255), allowNull: true },
      is_read: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      read_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
    await queryInterface.addIndex('notifications', ['user_id', 'is_read']);

    // 12. worker_locations
    await queryInterface.createTable('worker_locations', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      booking_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'bookings', key: 'id' },
        onDelete: 'CASCADE',
      },
      worker_profile_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'worker_profiles', key: 'id' },
        onDelete: 'CASCADE',
      },
      worker_user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
      },
      latitude: { type: Sequelize.DECIMAL(10, 7), allowNull: false },
      longitude: { type: Sequelize.DECIMAL(10, 7), allowNull: false },
      heading: { type: Sequelize.DECIMAL(6, 2), allowNull: true },
      speed: { type: Sequelize.DECIMAL(6, 2), allowNull: true },
      accuracy: { type: Sequelize.DECIMAL(8, 2), allowNull: true },
      source: { type: Sequelize.ENUM('gps', 'demo_simulator'), allowNull: false, defaultValue: 'gps' },
      is_sharing: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    // 13. disputes
    await queryInterface.createTable('disputes', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      booking_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'bookings', key: 'id' },
        onDelete: 'CASCADE',
      },
      raised_by: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'RESTRICT',
      },
      reason: { type: Sequelize.STRING(160), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: false },
      status: {
        type: Sequelize.ENUM('open', 'investigating', 'resolved', 'dismissed'),
        allowNull: false,
        defaultValue: 'open',
      },
      resolution_note: { type: Sequelize.TEXT, allowNull: true },
      resolved_by: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onDelete: 'SET NULL',
      },
      resolved_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    // 14. password_resets
    await queryInterface.createTable('password_resets', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
      },
      token_hash: { type: Sequelize.STRING(255), allowNull: false },
      otp_code_hash: { type: Sequelize.STRING(255), allowNull: true },
      expires_at: { type: Sequelize.DATE, allowNull: false },
      used_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    // 15. email_verifications
    await queryInterface.createTable('email_verifications', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      user_id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onDelete: 'CASCADE',
      },
      token_hash: { type: Sequelize.STRING(255), allowNull: false },
      otp_code_hash: { type: Sequelize.STRING(255), allowNull: false },
      expires_at: { type: Sequelize.DATE, allowNull: false },
      verified_at: { type: Sequelize.DATE, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    // 16. admin_settings
    await queryInterface.createTable('admin_settings', {
      id: { type: Sequelize.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
      setting_key: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      setting_value: { type: Sequelize.TEXT, allowNull: false },
      group_name: { type: Sequelize.STRING(50), allowNull: false, defaultValue: 'platform' },
      description: { type: Sequelize.STRING(300), allowNull: true },
      updated_by: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onDelete: 'SET NULL',
      },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });
  },

  async down(queryInterface) {
    const tables = [
      'admin_settings',
      'email_verifications',
      'password_resets',
      'disputes',
      'worker_locations',
      'notifications',
      'messages',
      'conversations',
      'reviews',
      'payments',
      'booking_status_history',
      'bookings',
      'worker_services',
      'worker_profiles',
      'service_categories',
      'users',
    ];
    for (const table of tables) {
      await queryInterface.dropTable(table);
    }
  },
};
