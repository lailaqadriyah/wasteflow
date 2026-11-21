const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboard.controller');
const facilityController = require('../controllers/facility.controller');
const intakeController = require('../controllers/intake.controller');
const optimizationController = require('../controllers/optimization.controller');
const aiController = require('../controllers/ai.controller');

const authRoutes = require('./auth.route');
const validate = require('../middlewares/validate.middleware');
const { optionalAuth } = require('../middlewares/auth.middleware');
const { createRouteSchema, updateRouteSchema, createMaterialSchema, updateMaterialSchema } = require('../validations/facility.validation');
const { createIntakeSchema } = require('../validations/intake.validation');
const { runOptimizationSchema, runAiAnalysisSchema } = require('../validations/optimization.validation');

router.use(optionalAuth);

// Auth
router.use('/auth', authRoutes);

// Dashboard
router.get('/dashboard', dashboardController.getDashboard);

// Facilities, Materials & Treatment Routes
router.get('/facilities', facilityController.getFacilities);
router.get('/materials', facilityController.getMaterials);
router.post('/materials', validate(createMaterialSchema), facilityController.createMaterial);
router.put('/materials/:id', validate(updateMaterialSchema), facilityController.updateMaterial);
router.delete('/materials/:id', facilityController.deleteMaterial);
router.get('/routes', facilityController.getRoutes);
router.post('/routes', validate(createRouteSchema), facilityController.createRoute);
router.put('/routes/:id', validate(updateRouteSchema), facilityController.updateRoute);

// Waste Intake Batches
router.get('/intakes', intakeController.getIntakes);
router.get('/intakes/:id', intakeController.getIntakeById);
router.post('/intakes', validate(createIntakeSchema), intakeController.createIntake);

// Optimization Runs & AI Analysis
router.get('/optimization/validate/:batch_id', optimizationController.validateBatchFeasibility);
router.post('/optimization/run', validate(runOptimizationSchema), optimizationController.runOptimization);
router.get('/optimization/runs', optimizationController.getRuns);
router.get('/optimization/runs/:id', optimizationController.getRunById);
router.post('/optimization/runs/:id/analysis', validate(runAiAnalysisSchema), aiController.requestAnalysis);

// AI History
router.get('/ai/history', aiController.getAiHistory);
router.get('/ai/analyses/:id', aiController.getAnalysisById);

module.exports = router;
