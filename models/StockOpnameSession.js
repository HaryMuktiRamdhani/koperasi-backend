const { DataTypes } = require("sequelize");
const sequelize = require("../src/config/database");

const StockOpnameSession = sequelize.define(
  "StockOpnameSession",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    sessionNumber: {
      type: DataTypes.STRING(32),
      allowNull: false,
      unique: true,
    },
    title: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    opnameDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    scopeType: {
      type: DataTypes.STRING(20),
      allowNull: false,
      validate: {
        isIn: [["all", "selected"]],
      },
    },
    status: {
      type: DataTypes.STRING(30),
      allowNull: false,
      defaultValue: "draft",
      validate: {
        isIn: [[
          "draft",
          "in_progress",
          "pending_review",
          "revision_required",
          "completed",
          "cancelled",
        ]],
      },
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    reviewNotes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    createdBy: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    startedBy: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    startedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    submittedBy: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    submittedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    reviewedBy: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    reviewedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    finalizedBy: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    finalizedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    cancelledBy: {
      type: DataTypes.UUID,
      allowNull: true,
    },
    cancelledAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: "stock_opname_sessions",
    timestamps: true,
  },
);

module.exports = StockOpnameSession;
