module.exports = (sequelize, DataTypes) => {
  const AiAnalysis = sequelize.define(
    'AiAnalysis',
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
      requested_by: {
        type: DataTypes.UUID,
        allowNull: true
      },
      provider: {
        type: DataTypes.STRING(50),
        allowNull: false,
        defaultValue: 'gemini'
      },
      model: {
        type: DataTypes.STRING(100),
        allowNull: true
      },
      prompt_version: {
        type: DataTypes.STRING(50),
        allowNull: true
      },
      input_json: {
        type: DataTypes.JSON,
        allowNull: false
      },
      output_json: {
        type: DataTypes.JSON,
        allowNull: true
      },
      validation_status: {
        type: DataTypes.ENUM('valid', 'invalid', 'failed'),
        allowNull: false,
        defaultValue: 'failed'
      },
      latency_ms: {
        type: DataTypes.INTEGER,
        allowNull: true
      },
      error_code: {
        type: DataTypes.STRING(80),
        allowNull: true
      },
      error_message: {
        type: DataTypes.TEXT,
        allowNull: true
      }
    },
    {
      tableName: 'ai_analyses',
      underscored: true,
      timestamps: true
    }
  );

  AiAnalysis.associate = (models) => {
    AiAnalysis.belongsTo(models.OptimizationRun, { foreignKey: 'run_id', as: 'run' });
    AiAnalysis.belongsTo(models.User, { foreignKey: 'requested_by', as: 'requester' });
  };

  return AiAnalysis;
};
