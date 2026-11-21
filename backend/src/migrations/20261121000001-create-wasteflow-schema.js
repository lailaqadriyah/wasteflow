'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('users', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      name: { type: Sequelize.STRING(100), allowNull: false },
      email: { type: Sequelize.STRING(150), allowNull: false, unique: true },
      password_hash: { type: Sequelize.STRING(255), allowNull: false },
      role: { type: Sequelize.ENUM('admin', 'operator'), allowNull: false, defaultValue: 'operator' },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    await queryInterface.createTable('facilities', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      name: { type: Sequelize.STRING(150), allowNull: false },
      location: { type: Sequelize.STRING(255), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    await queryInterface.createTable('material_types', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      name: { type: Sequelize.STRING(100), allowNull: false, unique: true },
      unit: { type: Sequelize.STRING(20), allowNull: false, defaultValue: 'kg' },
      description: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    await queryInterface.createTable('treatment_routes', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      facility_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'facilities', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      name: { type: Sequelize.STRING(120), allowNull: false },
      description: { type: Sequelize.TEXT, allowNull: true },
      capacity_kg: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      period_key: { type: Sequelize.ENUM('day', 'week', 'month'), allowNull: false, defaultValue: 'day' },
      is_active: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    await queryInterface.createTable('route_material_profiles', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      route_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'treatment_routes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      material_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'material_types', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      is_compatible: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      cost_per_kg: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      recovery_yield: { type: Sequelize.DECIMAL(5, 4), allowNull: false, defaultValue: 0 },
      residual_yield: { type: Sequelize.DECIMAL(5, 4), allowNull: false, defaultValue: 0 },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    await queryInterface.addIndex('route_material_profiles', ['route_id', 'material_id'], {
      unique: true,
      name: 'uniq_route_material_profile'
    });

    await queryInterface.createTable('waste_intake_batches', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      facility_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'facilities', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      created_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      batch_code: { type: Sequelize.STRING(50), allowNull: false, unique: true },
      intake_date: { type: Sequelize.DATEONLY, allowNull: false },
      data_source: { type: Sequelize.ENUM('synthetic', 'field'), allowNull: false, defaultValue: 'synthetic' },
      notes: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    await queryInterface.createTable('waste_intake_items', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      batch_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'waste_intake_batches', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      material_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'material_types', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      },
      quantity_kg: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    await queryInterface.addIndex('waste_intake_items', ['batch_id', 'material_id'], {
      unique: true,
      name: 'uniq_batch_material_item'
    });

    await queryInterface.createTable('optimization_runs', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      batch_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'waste_intake_batches', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      created_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      status: { type: Sequelize.ENUM('optimal', 'feasible', 'infeasible', 'unbounded', 'error'), allowNull: false },
      weights: { type: Sequelize.JSON, allowNull: false },
      metrics: { type: Sequelize.JSON, allowNull: true },
      baseline_metrics: { type: Sequelize.JSON, allowNull: true },
      validation_summary: { type: Sequelize.JSON, allowNull: true },
      input_snapshot: { type: Sequelize.JSON, allowNull: false },
      result_snapshot: { type: Sequelize.JSON, allowNull: true },
      solver_version: { type: Sequelize.STRING(50), allowNull: true },
      runtime_ms: { type: Sequelize.INTEGER, allowNull: true },
      error_message: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    await queryInterface.createTable('optimization_allocations', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      run_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'optimization_runs', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      material_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'material_types', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      },
      route_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'treatment_routes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      },
      allocated_kg: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
      parameter_snapshot: { type: Sequelize.JSON, allowNull: false },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });

    await queryInterface.createTable('ai_analyses', {
      id: { type: Sequelize.UUID, defaultValue: Sequelize.UUIDV4, primaryKey: true },
      run_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'optimization_runs', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      requested_by: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL'
      },
      provider: { type: Sequelize.STRING(50), allowNull: false, defaultValue: 'gemini' },
      model: { type: Sequelize.STRING(100), allowNull: true },
      prompt_version: { type: Sequelize.STRING(50), allowNull: true },
      input_json: { type: Sequelize.JSON, allowNull: false },
      output_json: { type: Sequelize.JSON, allowNull: true },
      validation_status: { type: Sequelize.ENUM('valid', 'invalid', 'failed'), allowNull: false, defaultValue: 'failed' },
      latency_ms: { type: Sequelize.INTEGER, allowNull: true },
      error_code: { type: Sequelize.STRING(80), allowNull: true },
      error_message: { type: Sequelize.TEXT, allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') }
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('ai_analyses');
    await queryInterface.dropTable('optimization_allocations');
    await queryInterface.dropTable('optimization_runs');
    await queryInterface.dropTable('waste_intake_items');
    await queryInterface.dropTable('waste_intake_batches');
    await queryInterface.dropTable('route_material_profiles');
    await queryInterface.dropTable('treatment_routes');
    await queryInterface.dropTable('material_types');
    await queryInterface.dropTable('facilities');
    await queryInterface.dropTable('users');
  }
};
