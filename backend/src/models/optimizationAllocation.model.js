module.exports = (sequelize, DataTypes) => {
  const OptimizationAllocation = sequelize.define(
    'OptimizationAllocation',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      run_id: {
        type: DataTypes.UUID,
        allowNull: false
      },
      material_id: {
        type: DataTypes.UUID,
        allowNull: false
      },
      route_id: {
        type: DataTypes.UUID,
        allowNull: false
      },
      allocated_kg: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false
      },
      parameter_snapshot: {
        type: DataTypes.JSON,
        allowNull: false
      }
    },
    {
      tableName: 'optimization_allocations',
      underscored: true,
      timestamps: true
    }
  );

  OptimizationAllocation.associate = (models) => {
    OptimizationAllocation.belongsTo(models.OptimizationRun, { foreignKey: 'run_id', as: 'run' });
    OptimizationAllocation.belongsTo(models.MaterialType, { foreignKey: 'material_id', as: 'material' });
    OptimizationAllocation.belongsTo(models.TreatmentRoute, { foreignKey: 'route_id', as: 'route' });
  };

  return OptimizationAllocation;
};
