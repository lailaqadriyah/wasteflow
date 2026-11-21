const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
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

  const batch1Id = '66666666-6666-4666-8666-666666666661';
  const batch2Id = '66666666-6666-4666-8666-666666666662';

  await prisma.user.upsert({
    where: { email: 'admin@wasteflow.id' },
    update: {},
    create: {
      id: adminId,
      name: 'Admin TPS3R',
      email: 'admin@wasteflow.id',
      password_hash: passwordHash,
      role: 'admin',
      is_active: true
    }
  });

  await prisma.user.upsert({
    where: { email: 'operator@wasteflow.id' },
    update: {},
    create: {
      id: operatorId,
      name: 'Operator TPS3R',
      email: 'operator@wasteflow.id',
      password_hash: passwordHash,
      role: 'operator',
      is_active: true
    }
  });

  await prisma.facility.upsert({
    where: { id: facilityId },
    update: { name: 'TPS3R Demo', location: 'Padang (Demo Pilot)' },
    create: {
      id: facilityId,
      name: 'TPS3R Demo',
      location: 'Padang (Demo Pilot)'
    }
  });

  const materials = [
    { id: matOrganicId, name: 'Sampah Organik Basah', unit: 'kg', description: 'Sampah organik dapur dan taman' },
    { id: matPlasticId, name: 'Plastik Kemasan', unit: 'kg', description: 'Kemasan plastik dan botol PET/PP' },
    { id: matPaperId, name: 'Kertas & Kardus', unit: 'kg', description: 'Kertas kantor, koran, dan kardus kering' },
    { id: matMixedId, name: 'Residu Campuran', unit: 'kg', description: 'Material campuran sulit dipilah' }
  ];

  for (const m of materials) {
    await prisma.materialType.upsert({
      where: { id: m.id },
      update: { name: m.name, unit: m.unit, description: m.description },
      create: m
    });
  }

  const routes = [
    {
      id: routeSortingId,
      facility_id: facilityId,
      name: 'Sorting (Pemilahan)',
      description: 'Pemilahan manual plastik dan kertas untuk dijual ke pengepul.',
      capacity_kg: 600,
      period_key: 'day',
      is_active: true
    },
    {
      id: routeCompostId,
      facility_id: facilityId,
      name: 'Composting (Pengomposan)',
      description: 'Pengomposan aerob sampah organik basah menjadi kompos.',
      capacity_kg: 650,
      period_key: 'day',
      is_active: true
    },
    {
      id: routeResidualId,
      facility_id: facilityId,
      name: 'Residual Handling',
      description: 'Pengangkutan residu ke TPA setelah pemilahan akhir.',
      capacity_kg: 300,
      period_key: 'day',
      is_active: true
    }
  ];

  for (const r of routes) {
    await prisma.treatmentRoute.upsert({
      where: { id: r.id },
      update: {
        name: r.name,
        description: r.description,
        capacity_kg: r.capacity_kg,
        period_key: r.period_key,
        is_active: r.is_active
      },
      create: r
    });
  }

  const profiles = [
    // Sorting
    { route_id: routeSortingId, material_id: matOrganicId, is_compatible: false, cost_per_kg: 0, recovery_yield: 0, residual_yield: 0 },
    { route_id: routeSortingId, material_id: matPlasticId, is_compatible: true, cost_per_kg: 900, recovery_yield: 0.80, residual_yield: 0.10 },
    { route_id: routeSortingId, material_id: matPaperId, is_compatible: true, cost_per_kg: 700, recovery_yield: 0.85, residual_yield: 0.05 },
    { route_id: routeSortingId, material_id: matMixedId, is_compatible: false, cost_per_kg: 0, recovery_yield: 0, residual_yield: 0 },
    // Composting
    { route_id: routeCompostId, material_id: matOrganicId, is_compatible: true, cost_per_kg: 400, recovery_yield: 0.62, residual_yield: 0.12 },
    { route_id: routeCompostId, material_id: matPlasticId, is_compatible: false, cost_per_kg: 0, recovery_yield: 0, residual_yield: 0 },
    { route_id: routeCompostId, material_id: matPaperId, is_compatible: false, cost_per_kg: 0, recovery_yield: 0, residual_yield: 0 },
    { route_id: routeCompostId, material_id: matMixedId, is_compatible: false, cost_per_kg: 0, recovery_yield: 0, residual_yield: 0 },
    // Residual
    { route_id: routeResidualId, material_id: matOrganicId, is_compatible: true, cost_per_kg: 1200, recovery_yield: 0, residual_yield: 1.0 },
    { route_id: routeResidualId, material_id: matPlasticId, is_compatible: true, cost_per_kg: 1200, recovery_yield: 0, residual_yield: 1.0 },
    { route_id: routeResidualId, material_id: matPaperId, is_compatible: true, cost_per_kg: 1200, recovery_yield: 0, residual_yield: 1.0 },
    { route_id: routeResidualId, material_id: matMixedId, is_compatible: true, cost_per_kg: 1200, recovery_yield: 0, residual_yield: 0.20 }
  ];

  for (const p of profiles) {
    await prisma.routeMaterialProfile.upsert({
      where: {
        route_id_material_id: {
          route_id: p.route_id,
          material_id: p.material_id
        }
      },
      update: p,
      create: p
    });
  }

  await prisma.wasteIntakeBatch.upsert({
    where: { batch_code: 'WF-001' },
    update: {},
    create: {
      id: batch1Id,
      facility_id: facilityId,
      created_by: operatorId,
      batch_code: 'WF-001',
      intake_date: '2026-11-18',
      data_source: 'field',
      notes: 'Penerimaan harian reguler TPS3R Demo',
      items: {
        create: [
          { material_id: matOrganicId, quantity_kg: 500 },
          { material_id: matPlasticId, quantity_kg: 350 },
          { material_id: matPaperId, quantity_kg: 200 },
          { material_id: matMixedId, quantity_kg: 150 }
        ]
      }
    }
  });

  await prisma.wasteIntakeBatch.upsert({
    where: { batch_code: 'WF-002' },
    update: {},
    create: {
      id: batch2Id,
      facility_id: facilityId,
      created_by: operatorId,
      batch_code: 'WF-002',
      intake_date: '2026-11-17',
      data_source: 'synthetic',
      notes: 'Data simulasi pengujian kapasitas',
      items: {
        create: [
          { material_id: matOrganicId, quantity_kg: 430 },
          { material_id: matPlasticId, quantity_kg: 300 },
          { material_id: matPaperId, quantity_kg: 150 },
          { material_id: matMixedId, quantity_kg: 100 }
        ]
      }
    }
  });

  console.log('Supabase Prisma seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
