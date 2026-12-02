module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.addIndex(
        "stock_opname_audit_events",
        ["eventType", "createdAt"],
        {
          name: "stock_opname_audit_type_created_idx",
          transaction,
        },
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.removeIndex(
        "stock_opname_audit_events",
        "stock_opname_audit_type_created_idx",
        { transaction },
      );
    });
  },
};
