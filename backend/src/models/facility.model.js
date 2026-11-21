module.exports = (sequelize, DataTypes) => {
  const Facility = sequelize.define(
    'Facility',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      name: {
        type: DataTypes.STRING(150),
        allowNull: false
      },
      location: {
        type: DataTypes.STRING(255),
        allowNull: true
      }
    },
    {
      tableName: 'facilities',
      underscored: true,
      timestamps: true
    }
  );

  Facility.associate = (models) => {
    Facility.hasMany(models.TreatmentRoute, { foreignKey: 'facility_id', as: 'treatmentRoutes' });
    Facility.hasMany(models.WasteIntakeBatch, { foreignKey: 'facility_id', as: 'intakeBatches' });
  };

  return Facility;
};
