const { DataTypes } = require("sequelize");
const sequelize = require("../src/config/database");

const StockOpnameItem = sequelize.define(
  "StockOpnameItem",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    sessionId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    itemId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    systemStock: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    systemStockAtCount: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    physicalStock: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    difference: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    stockVersionAtCount: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    assignedUserId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    assignedByUserId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    assignedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    countedByUserId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    countedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    varianceReason: {
      type: DataTypes.STRING(150),
      allowNull: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    countStatus: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "pending",
      validate: {
        isIn: [["pending", "counted"]],
      },
    },
    taskStatus: {
      type: DataTypes.STRING(24),
      allowNull: false,
      defaultValue: "pending",
      validate: {
        isIn: [["pending", "saved", "revision_required", "revised"]],
      },
    },
    revisionNotes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    revisionRequestedBy: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    revisionRequestedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    revisionCompletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: "stock_opname_items",
    timestamps: true,
  },
);

module.exports = StockOpnameItem;
