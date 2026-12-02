const { DataTypes } = require("sequelize");
const sequelize = require("../src/config/database");

const StockMovement = sequelize.define(
  "StockMovement",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    itemId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    stockVersion: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    quantityDelta: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    stockBefore: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    stockAfter: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    sourceType: {
      type: DataTypes.STRING(40),
      allowNull: false,
    },
    sourceId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
  },
  {
    tableName: "stock_movements",
    timestamps: true,
  },
);

module.exports = StockMovement;
