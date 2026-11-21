module.exports = (sequelize, DataTypes) => {
  const OptimizationRun = sequelize.define(
    'OptimizationRun',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      batch_id: {
        type: DataTypes.UUID,
        allowNull: false
      },
      created_by: {
        type: DataTypes.UUID,
        allowNull: true
      },
      status: {
        type: DataTypes.ENUM('optimal', 'feasible', 'infeasible', 'unbounded', 'error'),
        allowNull: false
      },
      weights: {
        type: DataTypes.JSON,
        allowNull: false
      },
      metrics: {
        type: DataTypes.JSON,
        allowNull: true
      },
      baseline_metrics: {
        type: DataTypes.JSON,
        allowNull: true
      },
      validation_summary: {
        type: DataTypes.JSON,
        allowNull: true
      },
      input_snapshot: {
        type: DataTypes.JSON,
        allowNull: false
      },
      result_snapshot: {
        type: DataTypes.JSON,
        allowNull: true
      },
      solver_version: {
        type: DataTypes.STRING(50),
        allowNull: true
      },
      runtime_ms: {
        type: DataTypes.INTEGER,
        allowNull: true
      },
      error_message: {
        type: DataTypes.TEXT,
        allowNull: true
      }
    },
    {
      tableName: 'optimization_runs',
      underscored: true,
      timestamps: true
    }
  );

  OptimizationRun.associate = (models) => {
    OptimizationRun.belongsTo(models.WasteIntakeBatch, { foreignKey: 'batch_id', as: 'batch' });
    OptimizationRun.belongsTo(models.User, { foreignKey: 'created_by', as: 'creator' });
    OptimizationRun.hasMany(models.OptimizationAllocation, { foreignKey: 'run_id', as: 'allocations', onDelete: 'CASCADE' });
    OptimizationRun.hasMany(models.AiAnalysis, { foreignKey: 'run_id', as: 'aiAnalyses' });
  };

  return OptimizationRun;
};
