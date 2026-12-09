module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.addColumn(
        "stock_opname_items",
        "taskStatus",
        {
          type: Sequelize.STRING(24),
          allowNull: false,
          defaultValue: "pending",
        },
        { transaction },
      );
      await queryInterface.addColumn(
        "stock_opname_items",
        "revisionNotes",
        { type: Sequelize.TEXT, allowNull: true },
        { transaction },
      );
      await queryInterface.addColumn(
        "stock_opname_items",
        "revisionRequestedBy",
        {
          type: Sequelize.UUID,
          allowNull: true,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "SET NULL",
        },
        { transaction },
      );
      await queryInterface.addColumn(
        "stock_opname_items",
        "revisionRequestedAt",
        { type: Sequelize.DATE, allowNull: true },
        { transaction },
      );
      await queryInterface.addColumn(
        "stock_opname_items",
        "revisionCompletedAt",
        { type: Sequelize.DATE, allowNull: true },
        { transaction },
      );
      await queryInterface.sequelize.query(
        `UPDATE "stock_opname_items"
         SET "taskStatus" = 'saved'
         WHERE "countStatus" = 'counted' AND "physicalStock" IS NOT NULL`,
        { transaction },
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      for (const column of [
        "revisionCompletedAt",
        "revisionRequestedAt",
        "revisionRequestedBy",
        "revisionNotes",
        "taskStatus",
      ]) {
        await queryInterface.removeColumn("stock_opname_items", column, {
          transaction,
        });
      }
    });
  },
};
