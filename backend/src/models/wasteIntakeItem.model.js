module.exports = (sequelize, DataTypes) => {
  const WasteIntakeItem = sequelize.define(
    'WasteIntakeItem',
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
      material_id: {
        type: DataTypes.UUID,
        allowNull: false
      },
      quantity_kg: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false
      }
    },
    {
      tableName: 'waste_intake_items',
      underscored: true,
      timestamps: true,
      indexes: [
        {
          unique: true,
          fields: ['batch_id', 'material_id']
        }
      ]
    }
  );

  WasteIntakeItem.associate = (models) => {
    WasteIntakeItem.belongsTo(models.WasteIntakeBatch, { foreignKey: 'batch_id', as: 'batch' });
    WasteIntakeItem.belongsTo(models.MaterialType, { foreignKey: 'material_id', as: 'material' });
  };

  return WasteIntakeItem;
};
