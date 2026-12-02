module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      const actorReference = {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      };

      for (const [column, definition] of [
        ["startedBy", actorReference],
        ["submittedBy", actorReference],
        ["reviewedBy", actorReference],
        ["startedAt", { type: Sequelize.DATE, allowNull: true }],
        ["submittedAt", { type: Sequelize.DATE, allowNull: true }],
        ["reviewedAt", { type: Sequelize.DATE, allowNull: true }],
      ]) {
        await queryInterface.addColumn(
          "stock_opname_sessions",
          column,
          definition,
          { transaction },
        );
      }

      await queryInterface.addColumn(
        "stock_opname_items",
        "assignedByUserId",
        actorReference,
        { transaction },
      );
      await queryInterface.addColumn(
        "stock_opname_items",
        "assignedAt",
        { type: Sequelize.DATE, allowNull: true },
        { transaction },
      );
      await queryInterface.addColumn(
        "stock_opname_participants",
        "completedAt",
        { type: Sequelize.DATE, allowNull: true },
        { transaction },
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.removeColumn(
        "stock_opname_participants",
        "completedAt",
        { transaction },
      );
      await queryInterface.removeColumn(
        "stock_opname_items",
        "assignedAt",
        { transaction },
      );
      await queryInterface.removeColumn(
        "stock_opname_items",
        "assignedByUserId",
        { transaction },
      );
      for (const column of [
        "reviewedAt",
        "submittedAt",
        "startedAt",
        "reviewedBy",
        "submittedBy",
        "startedBy",
      ]) {
        await queryInterface.removeColumn(
          "stock_opname_sessions",
          column,
          { transaction },
        );
      }
    });
  },
};
