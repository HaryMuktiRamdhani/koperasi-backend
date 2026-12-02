module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.createTable(
        "stock_opname_audit_events",
        {
          id: {
            type: Sequelize.UUID,
            defaultValue: Sequelize.UUIDV4,
            allowNull: false,
            primaryKey: true,
          },
          sessionId: {
            type: Sequelize.UUID,
            allowNull: false,
            references: { model: "stock_opname_sessions", key: "id" },
            onUpdate: "CASCADE",
            onDelete: "CASCADE",
          },
          stockOpnameItemId: {
            type: Sequelize.UUID,
            allowNull: true,
            references: { model: "stock_opname_items", key: "id" },
            onUpdate: "CASCADE",
            onDelete: "SET NULL",
          },
          itemId: {
            type: Sequelize.UUID,
            allowNull: true,
            references: { model: "items", key: "id" },
            onUpdate: "CASCADE",
            onDelete: "SET NULL",
          },
          actorUserId: {
            type: Sequelize.UUID,
            allowNull: true,
            references: { model: "users", key: "id" },
            onUpdate: "CASCADE",
            onDelete: "SET NULL",
          },
          eventType: {
            type: Sequelize.STRING(50),
            allowNull: false,
          },
          previousData: {
            type: Sequelize.JSONB,
            allowNull: true,
          },
          newData: {
            type: Sequelize.JSONB,
            allowNull: true,
          },
          createdAt: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
          },
        },
        { transaction },
      );
      await queryInterface.addIndex(
        "stock_opname_audit_events",
        ["sessionId", "createdAt"],
        { name: "stock_opname_audit_session_created_idx", transaction },
      );
      await queryInterface.addIndex(
        "stock_opname_audit_events",
        ["stockOpnameItemId", "createdAt"],
        { name: "stock_opname_audit_item_created_idx", transaction },
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.dropTable("stock_opname_audit_events", {
        transaction,
      });
    });
  },
};
