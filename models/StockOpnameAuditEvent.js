const { DataTypes } = require("sequelize");
const sequelize = require("../src/config/database");

const StockOpnameAuditEvent = sequelize.define(
  "StockOpnameAuditEvent",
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
    stockOpnameItemId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    itemId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    actorUserId: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    eventType: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    previousData: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
    newData: {
      type: DataTypes.JSONB,
      allowNull: true,
    },
  },
  {
    tableName: "stock_opname_audit_events",
    createdAt: "createdAt",
    updatedAt: false,
    timestamps: true,
  },
);

module.exports = StockOpnameAuditEvent;
