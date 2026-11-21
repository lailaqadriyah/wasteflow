module.exports = (sequelize, DataTypes) => {
  const TreatmentRoute = sequelize.define(
    'TreatmentRoute',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      facility_id: {
        type: DataTypes.UUID,
        allowNull: false
      },
      name: {
        type: DataTypes.STRING(120),
        allowNull: false
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true
      },
      capacity_kg: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false
      },
      period_key: {
        type: DataTypes.ENUM('day', 'week', 'month'),
        allowNull: false,
        defaultValue: 'day'
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
      }
    },
    {
      tableName: 'treatment_routes',
      underscored: true,
      timestamps: true
    }
  );

  TreatmentRoute.associate = (models) => {
    TreatmentRoute.belongsTo(models.Facility, { foreignKey: 'facility_id', as: 'facility' });
    TreatmentRoute.hasMany(models.RouteMaterialProfile, { foreignKey: 'route_id', as: 'materialProfiles' });
    TreatmentRoute.hasMany(models.OptimizationAllocation, { foreignKey: 'route_id', as: 'allocations' });
  };

  return TreatmentRoute;
};
