module.exports = (sequelize, DataTypes) => {
  const RouteMaterialProfile = sequelize.define(
    'RouteMaterialProfile',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      route_id: {
        type: DataTypes.UUID,
        allowNull: false
      },
      material_id: {
        type: DataTypes.UUID,
        allowNull: false
      },
      is_compatible: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      cost_per_kg: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
        defaultValue: 0
      },
      recovery_yield: {
        type: DataTypes.DECIMAL(5, 4),
        allowNull: false,
        defaultValue: 0
      },
      residual_yield: {
        type: DataTypes.DECIMAL(5, 4),
        allowNull: false,
        defaultValue: 0
      }
    },
    {
      tableName: 'route_material_profiles',
      underscored: true,
      timestamps: true,
      indexes: [
        {
          unique: true,
          fields: ['route_id', 'material_id']
        }
      ]
    }
  );

  RouteMaterialProfile.associate = (models) => {
    RouteMaterialProfile.belongsTo(models.TreatmentRoute, { foreignKey: 'route_id', as: 'route' });
    RouteMaterialProfile.belongsTo(models.MaterialType, { foreignKey: 'material_id', as: 'material' });
  };

  return RouteMaterialProfile;
};
