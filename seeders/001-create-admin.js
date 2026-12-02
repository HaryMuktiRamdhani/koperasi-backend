require("dotenv").config();

const bcrypt = require("bcrypt");
const { randomUUID } = require("crypto");

function getAdminEmail() {
  const email = process.env.INITIAL_ADMIN_EMAIL?.trim();
  if (!email) {
    throw new Error("INITIAL_ADMIN_EMAIL wajib dikonfigurasi untuk seeder admin");
  }
  return email;
}

module.exports = {
  async up(queryInterface) {
    const email = getAdminEmail();
    const plainPassword = process.env.INITIAL_ADMIN_PASSWORD;
    if (!plainPassword || plainPassword.length < 12) {
      throw new Error(
        "INITIAL_ADMIN_PASSWORD wajib diisi dan minimal 12 karakter",
      );
    }
    const password = await bcrypt.hash(plainPassword, 10);

    await queryInterface.bulkInsert("users", [
      {
        id: randomUUID(),
        name: "Administrator",
        email,
        password,
        role: "admin",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
  },

  async down(queryInterface) {
    const email = getAdminEmail();
    await queryInterface.bulkDelete("users", {
      email,
    });
  },
};
