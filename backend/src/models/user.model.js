module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define(
    'User',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false
      },
      email: {
        type: DataTypes.STRING(150),
        allowNull: false,
        unique: true
      },
      password_hash: {
        type: DataTypes.STRING(255),
        allowNull: false
      },
      role: {
        type: DataTypes.ENUM('admin', 'operator'),
        allowNull: false,
        defaultValue: 'operator'
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
      }
    },
    {
      tableName: 'users',
      underscored: true,
      timestamps: true
    }
  );

  User.associate = (models) => {
    User.hasMany(models.WasteIntakeBatch, { foreignKey: 'created_by', as: 'intakeBatches' });
    User.hasMany(models.OptimizationRun, { foreignKey: 'created_by', as: 'optimizationRuns' });
    User.hasMany(models.AiAnalysis, { foreignKey: 'requested_by', as: 'aiAnalyses' });
  };

  return User;
};
