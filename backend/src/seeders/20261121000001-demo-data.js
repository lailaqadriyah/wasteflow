'use strict';

const bcrypt = require('bcryptjs');

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const passwordHash = await bcrypt.hash('Password123!', 10);

    const adminId = '11111111-1111-4111-8111-111111111111';
    const operatorId = '22222222-2222-4222-8222-222222222222';
    const facilityId = '33333333-3333-4333-8333-333333333333';

    const matOrganicId = '44444444-4444-4444-8444-444444444441';
    const matPlasticId = '44444444-4444-4444-8444-444444444442';
    const matPaperId = '44444444-4444-4444-8444-444444444443';
    const matMixedId = '44444444-4444-4444-8444-444444444444';

    const routeCompostId = '55555555-5555-4555-8555-555555555551';
    const routeSortingId = '55555555-5555-4555-8555-555555555552';
    const routeResidualId = '55555555-5555-4555-8555-555555555553';

    const batchId = '66666666-6666-4666-8666-666666666661';

    await queryInterface.bulkInsert('users', [
      {
        id: adminId,
        name: 'Admin TPS3R',
        email: 'admin@wasteflow.id',
        password_hash: passwordHash,
        role: 'admin',
        is_active: true,
        created_at: now,
        updated_at: now
      },
      {
        id: operatorId,
        name: 'Operator TPS3R',
        email: 'operator@wasteflow.id',
        password_hash: passwordHash,
        role: 'operator',
        is_active: true,
        created_at: now,
        updated_at: now
      }
    ]);

    await queryInterface.bulkInsert('facilities', [
      {
        id: facilityId,
        name: 'TPS3R Demo',
        location: 'Padang (Demo Pilot)',
        created_at: now,
        updated_at: now
      }
    ]);

    await queryInterface.bulkInsert('material_types', [
      { id: matOrganicId, name: 'Organik', unit: 'kg', description: 'Sampah organik dapur dan taman', created_at: now, updated_at: now },
      { id: matPlasticId, name: 'Plastik', unit: 'kg', description: 'Kemasan plastik dan botol PET/PP', created_at: now, updated_at: now },
      { id: matPaperId, name: 'Kertas & Kardus', unit: 'kg', description: 'Kertas kantor, koran, dan kardus kering', created_at: now, updated_at: now },
      { id: matMixedId, name: 'Residu / Campuran', unit: 'kg', description: 'Material campuran sulit dipilah', created_at: now, updated_at: now }
    ]);

    await queryInterface.bulkInsert('treatment_routes', [
      {
        id: routeCompostId,
        facility_id: facilityId,
        name: 'Komposting',
        description: 'Pengolahan aerobik untuk material organik',
        capacity_kg: 600.0,
        period_key: 'day',
        is_active: true,
        created_at: now,
        updated_at: now
      },
      {
        id: routeSortingId,
        facility_id: facilityId,
        name: 'Pemilahan & Daur Ulang',
        description: 'Pemilahan material bernilai ekonomis untuk daur ulang',
        capacity_kg: 600.0,
        period_key: 'day',
        is_active: true,
        created_at: now,
        updated_at: now
      },
      {
        id: routeResidualId,
        facility_id: facilityId,
        name: 'Pengolahan Residu',
        description: 'Penanganan residu akhir menuju TPA / RDF',
        capacity_kg: 500.0,
        period_key: 'day',
        is_active: true,
        created_at: now,
        updated_at: now
      }
    ]);

    await queryInterface.bulkInsert('route_material_profiles', [
      // Komposting
      { id: '77777777-7777-4777-8777-777777777701', route_id: routeCompostId, material_id: matOrganicId, is_compatible: true, cost_per_kg: 450, recovery_yield: 0.65, residual_yield: 0.15, created_at: now, updated_at: now },
      { id: '77777777-7777-4777-8777-777777777702', route_id: routeCompostId, material_id: matPlasticId, is_compatible: false, cost_per_kg: 0, recovery_yield: 0, residual_yield: 0, created_at: now, updated_at: now },
      { id: '77777777-7777-4777-8777-777777777703', route_id: routeCompostId, material_id: matPaperId, is_compatible: true, cost_per_kg: 500, recovery_yield: 0.45, residual_yield: 0.25, created_at: now, updated_at: now },
      { id: '77777777-7777-4777-8777-777777777704', route_id: routeCompostId, material_id: matMixedId, is_compatible: false, cost_per_kg: 0, recovery_yield: 0, residual_yield: 0, created_at: now, updated_at: now },
      // Pemilahan & Daur Ulang
      { id: '77777777-7777-4777-8777-777777777705', route_id: routeSortingId, material_id: matOrganicId, is_compatible: false, cost_per_kg: 0, recovery_yield: 0, residual_yield: 0, created_at: now, updated_at: now },
      { id: '77777777-7777-4777-8777-777777777706', route_id: routeSortingId, material_id: matPlasticId, is_compatible: true, cost_per_kg: 750, recovery_yield: 0.80, residual_yield: 0.15, created_at: now, updated_at: now },
      { id: '77777777-7777-4777-8777-777777777707', route_id: routeSortingId, material_id: matPaperId, is_compatible: true, cost_per_kg: 650, recovery_yield: 0.85, residual_yield: 0.10, created_at: now, updated_at: now },
      { id: '77777777-7777-4777-8777-777777777708', route_id: routeSortingId, material_id: matMixedId, is_compatible: true, cost_per_kg: 900, recovery_yield: 0.25, residual_yield: 0.65, created_at: now, updated_at: now },
      // Pengolahan Residu
      { id: '77777777-7777-4777-8777-777777777709', route_id: routeResidualId, material_id: matOrganicId, is_compatible: true, cost_per_kg: 300, recovery_yield: 0.05, residual_yield: 0.85, created_at: now, updated_at: now },
      { id: '77777777-7777-4777-8777-777777777710', route_id: routeResidualId, material_id: matPlasticId, is_compatible: true, cost_per_kg: 350, recovery_yield: 0.10, residual_yield: 0.85, created_at: now, updated_at: now },
      { id: '77777777-7777-4777-8777-777777777711', route_id: routeResidualId, material_id: matPaperId, is_compatible: true, cost_per_kg: 320, recovery_yield: 0.10, residual_yield: 0.85, created_at: now, updated_at: now },
      { id: '77777777-7777-4777-8777-777777777712', route_id: routeResidualId, material_id: matMixedId, is_compatible: true, cost_per_kg: 400, recovery_yield: 0.05, residual_yield: 0.90, created_at: now, updated_at: now }
    ]);

    await queryInterface.bulkInsert('waste_intake_batches', [
      {
        id: batchId,
        facility_id: facilityId,
        created_by: operatorId,
        batch_code: 'WF-001',
        intake_date: '2026-11-18',
        data_source: 'synthetic',
        notes: 'Batch simulasi awal untuk pengujian alur optimasi TPS3R Demo',
        created_at: now,
        updated_at: now
      }
    ]);

    await queryInterface.bulkInsert('waste_intake_items', [
      { id: '88888888-8888-4888-8888-888888888801', batch_id: batchId, material_id: matOrganicId, quantity_kg: 500, created_at: now, updated_at: now },
      { id: '88888888-8888-4888-8888-888888888802', batch_id: batchId, material_id: matPlasticId, quantity_kg: 300, created_at: now, updated_at: now },
      { id: '88888888-8888-4888-8888-888888888803', batch_id: batchId, material_id: matPaperId, quantity_kg: 250, created_at: now, updated_at: now },
      { id: '88888888-8888-4888-8888-888888888804', batch_id: batchId, material_id: matMixedId, quantity_kg: 200, created_at: now, updated_at: now }
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('waste_intake_items', null, {});
    await queryInterface.bulkDelete('waste_intake_batches', null, {});
    await queryInterface.bulkDelete('route_material_profiles', null, {});
    await queryInterface.bulkDelete('treatment_routes', null, {});
    await queryInterface.bulkDelete('material_types', null, {});
    await queryInterface.bulkDelete('facilities', null, {});
    await queryInterface.bulkDelete('users', null, {});
  }
};
