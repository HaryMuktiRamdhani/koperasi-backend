const { Item, User, StockOpname } = require("../../models");

const includeRelations = [
  { model: Item, attributes: ["id", "name", "imageUrl"] },
  { model: User, attributes: ["id", "name"] },
];

async function getAll(req, res) {
  try {
    const data = await StockOpname.findAll({
      include: includeRelations,
      order: [
        ["opnameDate", "DESC"],
        ["createdAt", "DESC"],
      ],
    });

    res.json(data);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Gagal mengambil data opname",
    });
  }
}

async function create(req, res) {
  return res.status(410).json({
    message:
      "Pencatatan opname langsung sudah dinonaktifkan. Gunakan sesi Stock Opname untuk persetujuan dan finalisasi.",
  });
}

module.exports = {
  getAll,
  create,
};