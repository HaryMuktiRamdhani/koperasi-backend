const { DataTypes } = require("sequelize");
const sequelize = require("../src/config/database");

const StockOpnameParticipant = sequelize.define(
  "StockOpnameParticipant",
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
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    assignedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "active",
      validate: {
        isIn: [["active", "completed", "revision_required", "revised", "removed"]],
      },
    },
    completedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: "stock_opname_participants",
    timestamps: true,
  },
);

module.exports = StockOpnameParticipant;
