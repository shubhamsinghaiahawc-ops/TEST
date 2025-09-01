const { DataTypes } = require("sequelize");

module.exports = (sequelize) => {
  const Meeting = sequelize.define(
    "Meeting",
    {
      id: {
        type: DataTypes.STRING,
        primaryKey: true,
        allowNull: false,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      type: {
        type: DataTypes.ENUM("LECTURE", "STANDARD"),
        defaultValue: "LECTURE",
      },
      class: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      subject: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      board: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      tableName: "Meeting",
      timestamps: true,
    }
  );

  return Meeting;
};
