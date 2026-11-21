module.exports = (sequelize, DataTypes) => {
  const MaterialType = sequelize.define(
    'MaterialType',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true
      },
      unit: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'kg'
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true
      }
    },
    {
      tableName: 'material_types',
      underscored: true,
      timestamps: true
    }
  );

  MaterialType.associate = (models) => {
    MaterialType.hasMany(models.RouteMaterialProfile, { foreignKey: 'material_id', as: 'routeProfiles' });
    MaterialType.hasMany(models.WasteIntakeItem, { foreignKey: 'material_id', as: 'intakeItems' });
    MaterialType.hasMany(models.OptimizationAllocation, { foreignKey: 'material_id', as: 'allocations' });
  };

  return MaterialType;
};
