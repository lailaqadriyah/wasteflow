module.exports = (sequelize, DataTypes) => {
  const WasteIntakeBatch = sequelize.define(
    'WasteIntakeBatch',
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
      created_by: {
        type: DataTypes.UUID,
        allowNull: true
      },
      batch_code: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true
      },
      intake_date: {
        type: DataTypes.DATEONLY,
        allowNull: false
      },
      data_source: {
        type: DataTypes.ENUM('synthetic', 'field'),
        allowNull: false,
        defaultValue: 'synthetic'
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true
      }
    },
    {
      tableName: 'waste_intake_batches',
      underscored: true,
      timestamps: true
    }
  );

  WasteIntakeBatch.associate = (models) => {
    WasteIntakeBatch.belongsTo(models.Facility, { foreignKey: 'facility_id', as: 'facility' });
    WasteIntakeBatch.belongsTo(models.User, { foreignKey: 'created_by', as: 'creator' });
    WasteIntakeBatch.hasMany(models.WasteIntakeItem, { foreignKey: 'batch_id', as: 'items', onDelete: 'CASCADE' });
    WasteIntakeBatch.hasMany(models.OptimizationRun, { foreignKey: 'batch_id', as: 'optimizationRuns' });
  };

  return WasteIntakeBatch;
};
