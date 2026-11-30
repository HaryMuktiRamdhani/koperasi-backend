module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {

      await queryInterface.addColumn(
        "students",
        "gender",
        {
          type: Sequelize.STRING,
          allowNull: true,
        },
        { transaction },
      );

      await queryInterface.sequelize.query(
        `ALTER TABLE "students"
           ADD CONSTRAINT "students_gender_valid"
           CHECK ("gender" IS NULL OR "gender" IN ('Laki-laki', 'Perempuan'))`,
        { transaction },
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.sequelize.query(
        'ALTER TABLE "students" DROP CONSTRAINT IF EXISTS "students_gender_valid"',
        { transaction },
      );
      await queryInterface.removeColumn("students", "gender", { transaction });
    });
  },
};