const Activity = sequelize.define('Activity', {
  userId: {
    type: DataTypes.INTEGER,
    references: {
      model: User,
      key: 'id'
    }
  },
  action: DataTypes.STRING,
  details: DataTypes.TEXT,
  ipAddress: DataTypes.STRING
});