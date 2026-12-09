const { Op } = require("sequelize");
const sequelize = require("../config/database");
const {
  Item,
  User,
  StockMovement,
  StockOpnameSession,
  StockOpnameItem,
  StockOpnameParticipant,
  StockOpnameAuditEvent,
} = require("../../models");
const ServiceError = require("../services/ServiceError");
const { recordStockMovement } = require("../services/stockMovementService");

const MAX_STOCK = 2147483647;
const MAX_TITLE_LENGTH = 150;
const MAX_REASON_LENGTH = 150;
const MAX_NOTES_LENGTH = 1000;
const SESSION_NUMBER_LOCK_KEY = 2026120201;
const EDITABLE_STATUSES = ["draft", "in_progress", "revision_required"];
const COUNT_RESULT_FIELDS = [
  "countStatus",
  "physicalStock",
  "systemStockAtCount",
  "difference",
  "stockVersionAtCount",
  "countedByUserId",
  "countedAt",
  "varianceReason",
  "taskStatus",
];
const PARTICIPANT_STATUSES = [
  "active",
  "completed",
  "revision_required",
  "revised",
];

function isUuid(value) {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  );
}

function parseStock(value) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && value.trim() === "") return null;
  const number = Number(value);
  if (!Number.isInteger(number) || number < 0 || number > MAX_STOCK) {
    return null;
  }
  return number;
}

function parseDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10) === value ? value : null;
}

function parseText(value, maxLength, label) {
  if (typeof value !== "string") {
    throw new ServiceError(400, `${label} tidak valid.`);
  }
  const cleanValue = value.trim();
  if (cleanValue.length > maxLength) {
    throw new ServiceError(
      400,
      `${label} maksimal ${maxLength} karakter.`,
    );
  }
  return cleanValue || null;
}

function validateSessionId(sessionId) {
  if (!isUuid(sessionId)) {
    throw new ServiceError(400, "ID sesi Stock Opname tidak valid.");
  }
}

function handleError(res, error, message) {
  if (error instanceof ServiceError) {
    return res.status(error.status).json({ message: error.message });
  }
  console.error(error);
  return res.status(500).json({ message });
}

async function recordAuditEvent({
  sessionId,
  stockOpnameItemId = null,
  itemId = null,
  actorUserId,
  eventType,
  previousData = null,
  newData = null,
  transaction,
}) {
  return StockOpnameAuditEvent.create(
    {
      sessionId,
      stockOpnameItemId,
      itemId,
      actorUserId,
      eventType,
      previousData,
      newData,
    },
    { transaction },
  );
}

function getCountSnapshot(sessionItem) {
  return {
    countStatus: sessionItem.countStatus,
    systemStockAtCount:
      sessionItem.systemStockAtCount === null
        ? null
        : Number(sessionItem.systemStockAtCount),
    physicalStock:
      sessionItem.physicalStock === null
        ? null
        : Number(sessionItem.physicalStock),
    difference:
      sessionItem.difference === null ? null : Number(sessionItem.difference),
    stockVersionAtCount:
      sessionItem.stockVersionAtCount === null
        ? null
        : Number(sessionItem.stockVersionAtCount),
    countedByUserId: sessionItem.countedByUserId,
    countedAt: sessionItem.countedAt,
    varianceReason: sessionItem.varianceReason,
    notes: sessionItem.notes,
    taskStatus: sessionItem.taskStatus,
    revisionNotes: sessionItem.revisionNotes,
    revisionRequestedBy: sessionItem.revisionRequestedBy,
    revisionRequestedAt: sessionItem.revisionRequestedAt,
    revisionCompletedAt: sessionItem.revisionCompletedAt,
  };
}

function buildSessionInclude(staffId = null) {
  return [
    {
      model: StockOpnameItem,
      as: "items",
      ...(staffId ? { where: { assignedUserId: staffId }, required: false } : {}),
      include: [
        {
          model: Item,
          as: "item",
          attributes: ["id", "name", "imageUrl", "stock"],
        },
        {
          model: User,
          as: "assignedStaff",
          attributes: ["id", "name", "role"],
        },
        {
          model: User,
          as: "counter",
          attributes: ["id", "name", "role"],
        },
        {
          model: User,
          as: "assignmentActor",
          attributes: ["id", "name", "role"],
        },
      ],
    },
    {
      model: StockOpnameParticipant,
      as: "participants",
      ...(staffId
        ? {
            where: {
              userId: staffId,
              status: { [Op.in]: PARTICIPANT_STATUSES },
            },
            required: false,
          }
        : {}),
      include: [
        {
          model: User,
          as: "user",
          attributes: ["id", "name", "role"],
        },
      ],
    },
    {
      model: User,
      as: "creator",
      attributes: ["id", "name"],
    },
    {
      model: User,
      as: "finalizer",
      attributes: ["id", "name"],
    },
    {
      model: User,
      as: "starter",
      attributes: ["id", "name"],
    },
    {
      model: User,
      as: "submitter",
      attributes: ["id", "name"],
    },
    {
      model: User,
      as: "reviewer",
      attributes: ["id", "name"],
    },
  ];
}

function isCompleteCount(item) {
  const physicalStock = Number(item.physicalStock);
  const systemStockAtCount = Number(item.systemStockAtCount);
  const difference = Number(item.difference);
  const stockVersionAtCount = Number(item.stockVersionAtCount);

  return (
    item.countStatus === "counted" &&
    item.physicalStock !== null &&
    Number.isInteger(physicalStock) &&
    physicalStock >= 0 &&
    physicalStock <= MAX_STOCK &&
    item.systemStockAtCount !== null &&
    Number.isInteger(systemStockAtCount) &&
    systemStockAtCount >= 0 &&
    systemStockAtCount <= MAX_STOCK &&
    Number.isInteger(difference) &&
    difference === physicalStock - systemStockAtCount &&
    item.stockVersionAtCount !== null &&
    Number.isInteger(stockVersionAtCount) &&
    stockVersionAtCount >= 0 &&
    Boolean(item.countedByUserId) &&
    Boolean(item.countedAt) &&
    (difference === 0 || Boolean(item.varianceReason?.trim()))
  );
}

function isSavedCount(item) {
  return (
    isCompleteCount(item) &&
    ["saved", "revised"].includes(item.taskStatus)
  );
}

function getCountSummary(items) {
  const counted = items.filter(isCompleteCount).length;
  return {
    total: items.length,
    counted,
    pending: items.length - counted,
  };
}

async function getCountSummaries(sessionIds) {
  const summaries = new Map(
    sessionIds.map((sessionId) => [
      sessionId,
      { total: 0, counted: 0, pending: 0 },
    ]),
  );
  if (!sessionIds.length) return summaries;

  const items = await StockOpnameItem.findAll({
    where: { sessionId: { [Op.in]: sessionIds } },
    attributes: ["sessionId", ...COUNT_RESULT_FIELDS],
  });
  const itemsBySession = new Map();
  for (const item of items) {
    const sessionItems = itemsBySession.get(item.sessionId) || [];
    sessionItems.push(item);
    itemsBySession.set(item.sessionId, sessionItems);
  }
  for (const [sessionId, sessionItems] of itemsBySession) {
    summaries.set(sessionId, getCountSummary(sessionItems));
  }
  return summaries;
}

async function buildNextSessionNumber(dateValue, transaction) {
  const prefix = `SO-${dateValue.replace(/-/g, "")}-`;
  const last = await StockOpnameSession.findOne({
    where: { sessionNumber: { [Op.like]: `${prefix}%` } },
    order: [
      [sequelize.fn("LENGTH", sequelize.col("sessionNumber")), "DESC"],
      ["sessionNumber", "DESC"],
    ],
    transaction,
  });
  const lastSequence = last
    ? Number(last.sessionNumber.slice(prefix.length))
    : 0;
  return `${prefix}${String(lastSequence + 1).padStart(4, "0")}`;
}

async function requireSessionAccess(sessionId, user, transaction) {
  validateSessionId(sessionId);
  const session = await StockOpnameSession.findByPk(sessionId, {
    transaction,
    ...(transaction ? { lock: transaction.LOCK.UPDATE } : {}),
  });
  if (!session) throw new ServiceError(404, "Sesi Stock Opname tidak ditemukan.");
  if (user.role === "admin") return session;

  const participant = await StockOpnameParticipant.findOne({
    where: {
      sessionId,
      userId: user.id,
      status: { [Op.in]: PARTICIPANT_STATUSES },
    },
    transaction,
  });
  if (!participant) {
    throw new ServiceError(403, "Anda tidak memiliki tugas pada sesi ini.");
  }
  return session;
}

async function getSessions(req, res) {
  try {
    let sessionIds;
    if (req.user.role !== "admin") {
      const participantRows = await StockOpnameParticipant.findAll({
        where: {
          userId: req.user.id,
          status: { [Op.in]: PARTICIPANT_STATUSES },
        },
        attributes: ["sessionId"],
      });
      sessionIds = [...new Set(participantRows.map((row) => row.sessionId))];
      if (!sessionIds.length) return res.json([]);
    }

    const data = await StockOpnameSession.findAll({
      ...(sessionIds ? { where: { id: { [Op.in]: sessionIds } } } : {}),
      include: buildSessionInclude(
        req.user.role === "admin" ? null : req.user.id,
      ),
      order: [
        ["opnameDate", "DESC"],
        ["createdAt", "DESC"],
      ],
    });
    const countSummaries = await getCountSummaries(
      data.map((session) => session.id),
    );
    return res.json(
      data.map((session) => ({
        ...session.toJSON(),
        countSummary: countSummaries.get(session.id),
      })),
    );
  } catch (error) {
    return handleError(res, error, "Gagal mengambil sesi Stock Opname.");
  }
}

async function getStaffSummary(req, res) {
  try {
    if (req.user.role !== "staff") {
      throw new ServiceError(403, "Ringkasan ini hanya tersedia untuk staff.");
    }

    const [participantRows, assignmentRows] = await Promise.all([
      StockOpnameParticipant.findAll({
        attributes: ["sessionId"],
        where: {
          userId: req.user.id,
          status: { [Op.in]: PARTICIPANT_STATUSES },
        },
        include: [
          {
            model: StockOpnameSession,
            attributes: [],
            where: { status: { [Op.ne]: "cancelled" } },
            required: true,
          },
        ],
        raw: true,
      }),
      StockOpnameItem.findAll({
        attributes: ["sessionId", ...COUNT_RESULT_FIELDS],
        where: { assignedUserId: req.user.id },
        include: [
          {
            model: StockOpnameSession,
            attributes: [],
            where: { status: { [Op.ne]: "cancelled" } },
            required: true,
          },
        ],
        raw: true,
      }),
    ]);

    const sessionIds = new Set(
      participantRows.map((participant) => participant.sessionId),
    );
    let assigned = 0;
    let counted = 0;
    assignmentRows.forEach((row) => {
      sessionIds.add(row.sessionId);
      assigned += 1;
      if (isCompleteCount(row)) counted += 1;
    });

    return res.json({
      sessions: sessionIds.size,
      assigned,
      counted,
      pending: Math.max(assigned - counted, 0),
    });
  } catch (error) {
    return handleError(res, error, "Gagal mengambil ringkasan tugas staff.");
  }
}

async function getFinalizedHistory(req, res) {
  try {
    if (req.user.role !== "admin") {
      throw new ServiceError(403, "Riwayat hasil hanya dapat dilihat admin.");
    }

    const limitValue = req.query.limit === undefined ? "25" : req.query.limit;
    const offsetValue =
      req.query.offset === undefined ? "0" : req.query.offset;
    if (
      typeof limitValue !== "string" ||
      !/^\d+$/.test(limitValue) ||
      Number(limitValue) < 1 ||
      Number(limitValue) > 100 ||
      typeof offsetValue !== "string" ||
      !/^\d+$/.test(offsetValue) ||
      !Number.isSafeInteger(Number(offsetValue))
    ) {
      throw new ServiceError(400, "Parameter halaman riwayat tidak valid.");
    }

    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";
    if (search.length > 100) {
      throw new ServiceError(400, "Pencarian maksimal 100 karakter.");
    }
    const fromDate =
      req.query.fromDate === undefined ? null : parseDate(req.query.fromDate);
    const toDate =
      req.query.toDate === undefined ? null : parseDate(req.query.toDate);
    if (
      (req.query.fromDate !== undefined && !fromDate) ||
      (req.query.toDate !== undefined && !toDate) ||
      (fromDate && toDate && fromDate > toDate)
    ) {
      throw new ServiceError(400, "Rentang tanggal riwayat tidak valid.");
    }

    const countedByUserId =
      req.query.staffId === undefined ? null : req.query.staffId;
    if (countedByUserId !== null && !isUuid(countedByUserId)) {
      throw new ServiceError(400, "ID petugas tidak valid.");
    }

    const varianceFilter =
      req.query.variance === undefined ? "all" : req.query.variance;
    if (!["all", "variance", "no_variance"].includes(varianceFilter)) {
      throw new ServiceError(400, "Filter selisih tidak valid.");
    }

    const sessionWhere = { status: "completed" };
    if (fromDate || toDate) {
      sessionWhere.opnameDate = {};
      if (fromDate) sessionWhere.opnameDate[Op.gte] = fromDate;
      if (toDate) sessionWhere.opnameDate[Op.lte] = toDate;
    }

    const sessionItemWhere = { countStatus: "counted" };
    if (countedByUserId) sessionItemWhere.countedByUserId = countedByUserId;
    if (varianceFilter === "variance") {
      sessionItemWhere.difference = { [Op.ne]: 0 };
    } else if (varianceFilter === "no_variance") {
      sessionItemWhere.difference = 0;
    }

    const where = { eventType: "stock_adjusted" };
    if (search) {
      where[Op.or] = [
        { "$item.name$": { [Op.iLike]: `%${search}%` } },
        sequelize.where(
          sequelize.literal(
            `"StockOpnameAuditEvent"."newData"->>'itemName'`,
          ),
          { [Op.iLike]: `%${search}%` },
        ),
        {
          "$StockOpnameSession.sessionNumber$": {
            [Op.iLike]: `%${search}%`,
          },
        },
        { "$StockOpnameSession.title$": { [Op.iLike]: `%${search}%` } },
      ];
    }

    const result = await StockOpnameAuditEvent.findAndCountAll({
      where,
      include: [
        {
          model: StockOpnameSession,
          where: sessionWhere,
          attributes: ["id", "sessionNumber", "title", "opnameDate", "finalizedAt"],
          required: true,
          include: [
            {
              model: User,
              as: "finalizer",
              attributes: ["id", "name", "role"],
            },
          ],
        },
        {
          model: Item,
          as: "item",
          attributes: ["id", "name"],
        },
        {
          model: StockOpnameItem,
          as: "sessionItem",
          where: sessionItemWhere,
          attributes: [
            "id",
            "systemStockAtCount",
            "physicalStock",
            "difference",
            "countedByUserId",
            "countedAt",
            "varianceReason",
            "notes",
          ],
          required: true,
          include: [
            {
              model: User,
              as: "counter",
              attributes: ["id", "name", "role"],
            },
          ],
        },
        {
          model: User,
          as: "actor",
          attributes: ["id", "name", "role"],
        },
      ],
      order: [
        ["createdAt", "DESC"],
        ["id", "DESC"],
      ],
      limit: Number(limitValue),
      offset: Number(offsetValue),
      distinct: true,
      col: "id",
    });

    return res.json({
      data: result.rows,
      total: result.count,
      limit: Number(limitValue),
      offset: Number(offsetValue),
    });
  } catch (error) {
    return handleError(res, error, "Gagal mengambil riwayat hasil Stock Opname.");
  }
}

async function createSession(req, res) {
  try {
    const title =
      typeof req.body.title === "string" ? req.body.title.trim() : "";
    if (!title) throw new ServiceError(400, "Nama sesi wajib diisi.");
    if (title.length > MAX_TITLE_LENGTH) {
      throw new ServiceError(
        400,
        `Nama sesi maksimal ${MAX_TITLE_LENGTH} karakter.`,
      );
    }

    const dateValue = parseDate(req.body.opnameDate);
    if (!dateValue) throw new ServiceError(400, "Tanggal sesi tidak valid.");
    const scopeType = req.body.scopeType;
    if (scopeType !== "all" && scopeType !== "selected") {
      throw new ServiceError(400, "Cakupan barang tidak valid.");
    }

    const itemIds = req.body.itemIds;
    if (
      scopeType === "selected" &&
      (!Array.isArray(itemIds) || itemIds.length === 0)
    ) {
      throw new ServiceError(400, "Pilih minimal satu barang.");
    }
    if (
      scopeType === "selected" &&
      (itemIds.some((id) => !isUuid(id)) ||
        new Set(itemIds).size !== itemIds.length)
    ) {
      throw new ServiceError(400, "Daftar barang tidak valid.");
    }
    const notes = parseText(req.body.notes || "", MAX_NOTES_LENGTH, "Catatan");

    const created = await sequelize.transaction(async (transaction) => {
      await sequelize.query("SELECT pg_advisory_xact_lock(:key)", {
        replacements: { key: SESSION_NUMBER_LOCK_KEY },
        transaction,
      });

      const items = await Item.findAll({
        where: {
          status: "Aktif",
          ...(scopeType === "selected" ? { id: { [Op.in]: itemIds } } : {}),
        },
        order: [["id", "ASC"]],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (scopeType === "selected" && items.length !== itemIds.length) {
        throw new ServiceError(
          400,
          "Sebagian barang tidak ditemukan atau sudah tidak aktif.",
        );
      }
      if (items.length === 0) {
        throw new ServiceError(400, "Tidak ada barang aktif dalam cakupan sesi.");
      }

      const session = await StockOpnameSession.create(
        {
          sessionNumber: await buildNextSessionNumber(dateValue, transaction),
          title,
          opnameDate: dateValue,
          scopeType,
          status: "draft",
          notes,
          createdBy: req.user.id,
        },
        { transaction },
      );

      await StockOpnameItem.bulkCreate(
        items.map((item) => ({
          sessionId: session.id,
          itemId: item.id,
          systemStock: Number(item.stock),
          countStatus: "pending",
        })),
        { transaction },
      );
      await recordAuditEvent({
        sessionId: session.id,
        actorUserId: req.user.id,
        eventType: "session_created",
        newData: {
          sessionNumber: session.sessionNumber,
          title: session.title,
          opnameDate: session.opnameDate,
          scopeType: session.scopeType,
          notes: session.notes,
          itemCount: items.length,
        },
        transaction,
      });
      return session;
    });

    const data = await StockOpnameSession.findByPk(created.id, {
      include: buildSessionInclude(),
    });
    return res.status(201).json({
      message: "Sesi Stock Opname berhasil dibuat.",
      data,
    });
  } catch (error) {
    return handleError(res, error, "Gagal membuat sesi Stock Opname.");
  }
}

async function getSession(req, res) {
  try {
    const session = await requireSessionAccess(
      req.params.sessionId,
      req.user,
    );
    const data = await StockOpnameSession.findByPk(session.id, {
      include: buildSessionInclude(
        req.user.role === "admin" ? null : req.user.id,
      ),
    });
    const countSummaries = await getCountSummaries([session.id]);
    return res.json({
      ...data.toJSON(),
      countSummary: countSummaries.get(session.id),
    });
  } catch (error) {
    return handleError(res, error, "Gagal mengambil detail sesi.");
  }
}

async function getAuditEvents(req, res) {
  try {
    const session = await requireSessionAccess(
      req.params.sessionId,
      req.user,
    );
    if (req.user.role !== "admin") {
      throw new ServiceError(403, "Riwayat aktivitas hanya dapat dilihat admin.");
    }

    const limitValue = req.query.limit === undefined ? "100" : req.query.limit;
    const offsetValue =
      req.query.offset === undefined ? "0" : req.query.offset;
    if (
      typeof limitValue !== "string" ||
      !/^\d+$/.test(limitValue) ||
      Number(limitValue) < 1 ||
      Number(limitValue) > 200 ||
      typeof offsetValue !== "string" ||
      !/^\d+$/.test(offsetValue) ||
      !Number.isSafeInteger(Number(offsetValue))
    ) {
      throw new ServiceError(400, "Parameter halaman riwayat tidak valid.");
    }
    const limit = Number(limitValue);
    const offset = Number(offsetValue);
    const where = { sessionId: session.id };
    const [total, data] = await Promise.all([
      StockOpnameAuditEvent.count({ where }),
      StockOpnameAuditEvent.findAll({
        where,
        include: [
          {
            model: User,
            as: "actor",
            attributes: ["id", "name", "role"],
          },
          {
            model: Item,
            as: "item",
            attributes: ["id", "name"],
          },
        ],
        order: [
          ["createdAt", "DESC"],
          ["id", "DESC"],
        ],
        limit,
        offset,
      }),
    ]);
    return res.json({ data, total, limit, offset });
  } catch (error) {
    return handleError(res, error, "Gagal mengambil riwayat aktivitas.");
  }
}

async function updateSession(req, res) {
  try {
    validateSessionId(req.params.sessionId);
    const updated = await sequelize.transaction(async (transaction) => {
      const session = await StockOpnameSession.findByPk(req.params.sessionId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!session) {
        throw new ServiceError(404, "Sesi Stock Opname tidak ditemukan.");
      }
      if (session.status !== "draft") {
        throw new ServiceError(
          409,
          "Informasi sesi hanya dapat diubah saat status draft.",
        );
      }

      const updates = {};
      if (req.body.title !== undefined) {
        const title =
          typeof req.body.title === "string" ? req.body.title.trim() : "";
        if (!title || title.length > MAX_TITLE_LENGTH) {
          throw new ServiceError(
            400,
            `Nama sesi wajib diisi dan maksimal ${MAX_TITLE_LENGTH} karakter.`,
          );
        }
        updates.title = title;
      }
      if (req.body.opnameDate !== undefined) {
        const dateValue = parseDate(req.body.opnameDate);
        if (!dateValue) throw new ServiceError(400, "Tanggal sesi tidak valid.");
        updates.opnameDate = dateValue;
      }
      if (req.body.notes !== undefined) {
        updates.notes = parseText(
          req.body.notes,
          MAX_NOTES_LENGTH,
          "Catatan",
        );
      }
      if (Object.keys(updates).length === 0) {
        throw new ServiceError(400, "Tidak ada informasi sesi yang diperbarui.");
      }
      const previousData = Object.fromEntries(
        Object.keys(updates).map((field) => [field, session.get(field)]),
      );
      await session.update(updates, { transaction });
      await recordAuditEvent({
        sessionId: session.id,
        actorUserId: req.user.id,
        eventType: "session_updated",
        previousData,
        newData: updates,
        transaction,
      });
      return session;
    });

    const data = await StockOpnameSession.findByPk(updated.id, {
      include: buildSessionInclude(),
    });
    return res.json({ message: "Sesi berhasil diperbarui.", data });
  } catch (error) {
    return handleError(res, error, "Gagal memperbarui sesi.");
  }
}

async function updateAssignments(req, res) {
  try {
    validateSessionId(req.params.sessionId);
    const assignments = req.body.assignments;
    if (!Array.isArray(assignments)) {
      throw new ServiceError(400, "Daftar penugasan tidak valid.");
    }
    const seenItems = new Set();
    for (const assignment of assignments) {
      if (
        !assignment ||
        !isUuid(assignment.itemId) ||
        (assignment.userId !== null && !isUuid(assignment.userId)) ||
        seenItems.has(assignment.itemId)
      ) {
        throw new ServiceError(400, "Data penugasan barang tidak valid.");
      }
      seenItems.add(assignment.itemId);
    }

    const changed = await sequelize.transaction(async (transaction) => {
      const session = await StockOpnameSession.findByPk(req.params.sessionId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!session) {
        throw new ServiceError(404, "Sesi Stock Opname tidak ditemukan.");
      }
      if (!EDITABLE_STATUSES.includes(session.status)) {
        throw new ServiceError(
          409,
          "Petugas tidak dapat diubah pada status sesi ini.",
        );
      }

      const sessionItems = await StockOpnameItem.findAll({
        where: { sessionId: session.id },
        order: [["itemId", "ASC"]],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      const sessionItemsById = new Map(
        sessionItems.map((item) => [item.itemId, item]),
      );
      if (assignments.some(({ itemId }) => !sessionItemsById.has(itemId))) {
        throw new ServiceError(
          400,
          "Barang yang ditugaskan tidak termasuk dalam sesi.",
        );
      }

      const userIds = [
        ...new Set(
          assignments
            .map(({ userId }) => userId)
            .filter((userId) => userId !== null),
        ),
      ];
      const staff = userIds.length
        ? await User.findAll({
            where: { id: { [Op.in]: userIds }, role: "staff", isActive: true },
            attributes: ["id", "name"],
            transaction,
          })
        : [];
      if (staff.length !== userIds.length) {
        throw new ServiceError(
          400,
          "Petugas harus merupakan akun staff yang aktif.",
        );
      }
      const previousUserIds = assignments
        .map(({ itemId }) => sessionItemsById.get(itemId)?.assignedUserId)
        .filter(Boolean);
      const assignmentUsers = await User.findAll({
        where: {
          id: { [Op.in]: [...new Set([...previousUserIds, ...userIds])] },
        },
        attributes: ["id", "name"],
        transaction,
      });
      const userNames = new Map(
        assignmentUsers.map((user) => [user.id, user.name]),
      );

      for (const { itemId, userId } of assignments) {
        const sessionItem = sessionItemsById.get(itemId);
        if (sessionItem.assignedUserId === userId) continue;

        const previousAssignment = {
          userId: sessionItem.assignedUserId,
          name: userNames.get(sessionItem.assignedUserId) || null,
        };
        const newAssignment = {
          userId,
          name: userId ? userNames.get(userId) || null : null,
        };
        const assignedAt = new Date();
        await sessionItem.update(
          {
            assignedUserId: userId,
            assignedByUserId: req.user.id,
            assignedAt,
            countedByUserId: null,
            countedAt: null,
            systemStockAtCount: null,
            physicalStock: null,
            difference: null,
            stockVersionAtCount: null,
            varianceReason: null,
            notes: null,
            countStatus: "pending",
            taskStatus: "pending",
            revisionNotes: null,
            revisionRequestedBy: null,
            revisionRequestedAt: null,
            revisionCompletedAt: null,
          },
          { transaction },
        );
        await recordAuditEvent({
          sessionId: session.id,
          stockOpnameItemId: sessionItem.id,
          itemId: sessionItem.itemId,
          actorUserId: req.user.id,
          eventType: "assignment_changed",
          previousData: previousAssignment,
          newData: { ...newAssignment, assignedAt },
          transaction,
        });
      }

      const participantRows = await StockOpnameParticipant.findAll({
        where: { sessionId: session.id },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      const assignedUserIds = new Set(
        sessionItems
          .map((item) => item.assignedUserId)
          .filter(Boolean),
      );
      const existingParticipantIds = new Set(
        participantRows.map((participant) => participant.userId),
      );
      for (const userId of assignedUserIds) {
        if (!existingParticipantIds.has(userId)) {
          await StockOpnameParticipant.create(
            {
              sessionId: session.id,
              userId,
              status: "active",
              assignedAt: new Date(),
            },
            { transaction },
          );
        }
      }
      const currentParticipants = await StockOpnameParticipant.findAll({
        where: { sessionId: session.id },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      for (const participant of currentParticipants) {
        const assignedItems = sessionItems.filter(
          (item) => item.assignedUserId === participant.userId,
        );
        const allCounted =
          assignedItems.length > 0 && assignedItems.every(isSavedCount);
        const hasRevisionRequest = assignedItems.some(
          (item) => item.taskStatus === "revision_required",
        );
        const status =
          assignedItems.length === 0
            ? "removed"
            : hasRevisionRequest
              ? "revision_required"
              : allCounted
                ? assignedItems.some((item) => item.taskStatus === "revised")
                  ? "revised"
                  : "completed"
                : "active";
        const completedAt =
          status === "completed"
            ? participant.completedAt || new Date()
            : null;
        const assignedAt =
          assignedItems.length > 0 && participant.status === "removed"
            ? new Date()
            : participant.assignedAt;
        if (
          participant.status !== status ||
          participant.completedAt?.getTime() !== completedAt?.getTime() ||
          participant.assignedAt?.getTime() !== assignedAt?.getTime()
        ) {
          await participant.update(
            { status, completedAt, assignedAt },
            { transaction },
          );
        }
      }

      return session;
    });

    const data = await StockOpnameSession.findByPk(changed.id, {
      include: buildSessionInclude(),
    });
    return res.json({ message: "Penugasan berhasil diperbarui.", data });
  } catch (error) {
    return handleError(res, error, "Gagal memperbarui penugasan.");
  }
}

async function startSession(req, res) {
  try {
    validateSessionId(req.params.sessionId);
    const session = await sequelize.transaction(async (transaction) => {
      const current = await StockOpnameSession.findByPk(req.params.sessionId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!current) {
        throw new ServiceError(404, "Sesi Stock Opname tidak ditemukan.");
      }
      if (current.status !== "draft") {
        throw new ServiceError(409, "Sesi tidak lagi berstatus draft.");
      }
      const items = await StockOpnameItem.findAll({
        where: { sessionId: current.id },
        attributes: ["id", "assignedUserId"],
        transaction,
      });
      if (items.length === 0 || items.some((item) => !item.assignedUserId)) {
        throw new ServiceError(
          409,
          "Tetapkan petugas untuk semua barang sebelum memulai sesi.",
        );
      }
      const activeStaffCount = await User.count({
        where: {
          id: { [Op.in]: items.map((item) => item.assignedUserId) },
          role: "staff",
          isActive: true,
        },
        transaction,
      });
      if (activeStaffCount !== new Set(items.map((item) => item.assignedUserId)).size) {
        throw new ServiceError(
          409,
          "Pastikan semua petugas sesi masih aktif sebelum memulai.",
        );
      }
      const startedAt = new Date();
      await current.update(
        {
          status: "in_progress",
          startedBy: req.user.id,
          startedAt,
        },
        { transaction },
      );
      await recordAuditEvent({
        sessionId: current.id,
        actorUserId: req.user.id,
        eventType: "session_started",
        previousData: { status: "draft" },
        newData: { status: "in_progress", startedAt },
        transaction,
      });
      return current;
    });

    const data = await StockOpnameSession.findByPk(session.id, {
      include: buildSessionInclude(),
    });
    return res.json({ message: "Sesi Stock Opname dimulai.", data });
  } catch (error) {
    return handleError(res, error, "Gagal memulai sesi.");
  }
}

async function saveCount(req, res) {
  try {
    const physicalStock = parseStock(req.body.physicalStock);
    if (physicalStock === null) {
      throw new ServiceError(
        400,
        "Stok fisik harus berupa angka bulat 0 atau lebih.",
      );
    }
    const varianceReason =
      req.body.varianceReason === undefined || req.body.varianceReason === ""
        ? null
        : parseText(req.body.varianceReason, MAX_REASON_LENGTH, "Alasan selisih");
    const notes =
      req.body.notes === undefined
        ? null
        : parseText(req.body.notes, MAX_NOTES_LENGTH, "Catatan");

    const sessionId = req.params.sessionId;
    const itemId = req.params.itemId;
    if (!isUuid(itemId)) {
      throw new ServiceError(400, "Barang pada sesi tidak valid.");
    }

    await sequelize.transaction(async (transaction) => {
      const session = await requireSessionAccess(
        sessionId,
        req.user,
        transaction,
      );
      if (!["in_progress", "revision_required"].includes(session.status)) {
        throw new ServiceError(
          409,
          "Penghitungan tidak dapat diubah pada status sesi ini.",
        );
      }
      if (req.user.role !== "staff") {
        throw new ServiceError(
          403,
          "Hasil hitung hanya dapat dimasukkan oleh staff yang ditugaskan.",
        );
      }

      const sessionItem = await StockOpnameItem.findOne({
        where: { sessionId, itemId, assignedUserId: req.user.id },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!sessionItem) {
        throw new ServiceError(
          403,
          "Barang ini tidak ditugaskan kepada Anda.",
        );
      }
      const isRevision = session.status === "revision_required";
      if (
        isRevision &&
        sessionItem.taskStatus !== "revision_required"
      ) {
        throw new ServiceError(
          403,
          "Hanya barang yang diminta untuk direvisi yang dapat diperbarui.",
        );
      }
      const item = await Item.findByPk(itemId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!item) throw new ServiceError(404, "Barang tidak ditemukan.");

      const difference = physicalStock - Number(item.stock);
      if (difference !== 0 && !varianceReason) {
        throw new ServiceError(
          400,
          "Alasan wajib diisi jika terdapat selisih stok.",
        );
      }
      const previousData = getCountSnapshot(sessionItem);
      const countedAt = new Date();
      const newData = {
        countStatus: "counted",
        systemStockAtCount: Number(item.stock),
        physicalStock,
        difference,
        stockVersionAtCount: Number(item.stockVersion),
        countedByUserId: req.user.id,
        countedAt,
        varianceReason,
        notes,
        taskStatus: isRevision ? "revised" : "saved",
        ...(isRevision ? { revisionCompletedAt: countedAt } : {}),
      };
      const isRecount =
        sessionItem.countStatus === "counted" ||
        sessionItem.physicalStock !== null;
      const isDuplicateSave =
        !isRevision &&
        isCompleteCount(sessionItem) &&
        sessionItem.taskStatus === "saved" &&
        Number(sessionItem.physicalStock) === physicalStock &&
        Number(sessionItem.systemStockAtCount) === Number(item.stock) &&
        Number(sessionItem.stockVersionAtCount) === Number(item.stockVersion) &&
        sessionItem.varianceReason === varianceReason &&
        sessionItem.notes === notes;
      if (!isDuplicateSave) {
        await sessionItem.update(newData, { transaction });
        await recordAuditEvent({
          sessionId,
          stockOpnameItemId: sessionItem.id,
          itemId,
          actorUserId: req.user.id,
          eventType: isRecount ? "count_revised" : "count_saved",
          previousData,
          newData: { ...newData, revisionNotes: sessionItem.revisionNotes },
          transaction,
        });
      }

      const assignedItems = await StockOpnameItem.findAll({
        where: {
          sessionId,
          assignedUserId: req.user.id,
        },
        attributes: COUNT_RESULT_FIELDS,
        transaction,
      });
      const allAssignedItemsComplete =
        assignedItems.length > 0 && assignedItems.every(isSavedCount);
      const hasPendingRevision = assignedItems.some(
        (assignedItem) => assignedItem.taskStatus === "revision_required",
      );
      const participantStatus = hasPendingRevision
        ? "revision_required"
        : allAssignedItemsComplete
          ? isRevision ||
            assignedItems.some(
              (assignedItem) => assignedItem.taskStatus === "revised",
            )
            ? "revised"
            : "completed"
          : "active";
      const participantCompletedAt = ["completed", "revised"].includes(
        participantStatus,
      )
        ? new Date()
        : null;
      await StockOpnameParticipant.update(
        {
          status: participantStatus,
          completedAt: participantCompletedAt,
        },
        {
          where: {
            sessionId,
            userId: req.user.id,
            status: { [Op.in]: PARTICIPANT_STATUSES },
          },
          transaction,
        },
      );

      const allSessionItems = await StockOpnameItem.findAll({
        where: { sessionId },
        attributes: COUNT_RESULT_FIELDS,
        transaction,
      });
      const allSessionCountsComplete =
        allSessionItems.length > 0 &&
        allSessionItems.every(isSavedCount) &&
        allSessionItems.every(
          (sessionCount) => sessionCount.taskStatus !== "revision_required",
        );
      if (
        allSessionCountsComplete &&
        ["in_progress", "revision_required"].includes(session.status)
      ) {
        const previousStatus = session.status;
        const submittedAt = new Date();
        await session.update(
          {
            status: "pending_review",
            reviewNotes: null,
            submittedBy: req.user.id,
            submittedAt,
          },
          { transaction },
        );
        await recordAuditEvent({
          sessionId,
          actorUserId: req.user.id,
          eventType: "session_submitted",
          previousData: { status: previousStatus },
          newData: { status: "pending_review", submittedAt },
          transaction,
        });
      }
    });

    const data = await StockOpnameSession.findByPk(sessionId, {
      include: buildSessionInclude(req.user.id),
    });
    const countSummaries = await getCountSummaries([sessionId]);
    return res.json({
      message: "Hasil hitung berhasil disimpan.",
      data: {
        ...data.toJSON(),
        countSummary: countSummaries.get(sessionId),
      },
    });
  } catch (error) {
    return handleError(res, error, "Gagal menyimpan hasil hitung.");
  }
}

async function submitForReview(req, res) {
  try {
    validateSessionId(req.params.sessionId);
    if (req.user.role !== "admin") {
      throw new ServiceError(
        403,
        "Hanya admin yang dapat mengirim sesi untuk pemeriksaan.",
      );
    }
    const result = await sequelize.transaction(async (transaction) => {
      const current = await requireSessionAccess(
        req.params.sessionId,
        req.user,
        transaction,
      );
      await current.reload({
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!["in_progress", "revision_required"].includes(current.status)) {
        throw new ServiceError(
          409,
          "Sesi tidak dapat dikirim untuk pemeriksaan pada status ini.",
        );
      }
      const sessionItems = await StockOpnameItem.findAll({
        where: { sessionId: current.id },
        attributes: COUNT_RESULT_FIELDS,
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      const countSummary = getCountSummary(sessionItems);
      const unsavedCount = sessionItems.filter(
        (sessionItem) => !isSavedCount(sessionItem),
      ).length;
      const pendingRevisionCount = sessionItems.filter(
        (sessionItem) => sessionItem.taskStatus === "revision_required",
      ).length;
      if (
        countSummary.total === 0 ||
        unsavedCount > 0 ||
        pendingRevisionCount > 0
      ) {
        return { blocked: true, countSummary, unsavedCount };
      }
      const previousData = {
        status: current.status,
        reviewNotes: current.reviewNotes,
      };
      const submittedAt = new Date();
      await current.update(
        {
          status: "pending_review",
          reviewNotes: null,
          submittedBy: req.user.id,
          submittedAt,
        },
        { transaction },
      );
      await recordAuditEvent({
        sessionId: current.id,
        actorUserId: req.user.id,
        eventType: "session_submitted",
        previousData,
        newData: { status: "pending_review", submittedAt },
        transaction,
      });
      return { session: current, countSummary };
    });

    if (result.blocked) {
      return res.status(409).json({
        message:
          "Semua barang harus selesai dihitung sebelum dikirim untuk pemeriksaan.",
        pendingCount: result.unsavedCount,
        countSummary: result.countSummary,
      });
    }

    const data = await StockOpnameSession.findByPk(result.session.id, {
      include: buildSessionInclude(
        req.user.role === "admin" ? null : req.user.id,
      ),
    });
    return res.json({
      message: "Sesi dikirim untuk pemeriksaan.",
      data: {
        ...data.toJSON(),
        countSummary: result.countSummary,
      },
    });
  } catch (error) {
    return handleError(res, error, "Gagal mengirim sesi untuk pemeriksaan.");
  }
}

async function requestRevision(req, res) {
  try {
    if (req.user.role !== "admin") {
      throw new ServiceError(403, "Hanya admin yang dapat meminta revisi.");
    }
    const body = req.body || {};
    validateSessionId(req.params.sessionId);
    const staffId = body.staffId;
    const itemIds = body.itemIds;
    if (
      !isUuid(staffId) ||
      !Array.isArray(itemIds) ||
      itemIds.length === 0 ||
      itemIds.some((itemId) => !isUuid(itemId)) ||
      new Set(itemIds).size !== itemIds.length
    ) {
      throw new ServiceError(
        400,
        "Pilih petugas dan minimal satu barang yang perlu direvisi.",
      );
    }
    const revisionNotes = parseText(
      body.notes,
      MAX_NOTES_LENGTH,
      "Alasan revisi",
    );
    if (!revisionNotes) {
      throw new ServiceError(400, "Alasan revisi wajib diisi.");
    }

    const session = await sequelize.transaction(async (transaction) => {
      const current = await StockOpnameSession.findByPk(req.params.sessionId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!current) {
        throw new ServiceError(404, "Sesi Stock Opname tidak ditemukan.");
      }
      if (current.status !== "pending_review") {
        throw new ServiceError(
          409,
          "Revisi hanya dapat diminta saat sesi menunggu pemeriksaan.",
        );
      }
      const revisionRequestedAt = new Date();
      const staffMember = await User.findOne({
        where: { id: staffId, role: "staff", isActive: true },
        attributes: ["id", "name"],
        transaction,
      });
      if (!staffMember) {
        throw new ServiceError(
          400,
          "Petugas revisi harus merupakan staff aktif.",
        );
      }
      const participant = await StockOpnameParticipant.findOne({
        where: {
          sessionId: current.id,
          userId: staffId,
          status: { [Op.in]: PARTICIPANT_STATUSES },
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!participant) {
        throw new ServiceError(
          400,
          "Staff tersebut bukan peserta sesi Stock Opname ini.",
        );
      }
      const revisionItems = await StockOpnameItem.findAll({
        where: {
          sessionId: current.id,
          itemId: { [Op.in]: itemIds },
          assignedUserId: staffId,
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (revisionItems.length !== itemIds.length) {
        throw new ServiceError(
          400,
          "Barang revisi harus ditugaskan kepada staff yang dipilih.",
        );
      }
      if (revisionItems.some((item) => !isSavedCount(item))) {
        throw new ServiceError(
          409,
          "Hasil barang yang diminta untuk revisi belum tersimpan dengan lengkap.",
        );
      }
      const previousData = {
        status: current.status,
        reviewNotes: current.reviewNotes,
      };
      for (const sessionItem of revisionItems) {
        const previousItemData = {
          taskStatus: sessionItem.taskStatus,
          revisionNotes: sessionItem.revisionNotes,
          physicalStock: sessionItem.physicalStock,
          difference: sessionItem.difference,
        };
        await sessionItem.update(
          {
            taskStatus: "revision_required",
            revisionNotes,
            revisionRequestedBy: req.user.id,
            revisionRequestedAt,
            revisionCompletedAt: null,
          },
          { transaction },
        );
        await recordAuditEvent({
          sessionId: current.id,
          stockOpnameItemId: sessionItem.id,
          itemId: sessionItem.itemId,
          actorUserId: req.user.id,
          eventType: "revision_requested",
          previousData: previousItemData,
          newData: {
            taskStatus: "revision_required",
            targetStaffId: staffMember.id,
            targetStaffName: staffMember.name,
            revisionNotes,
            requestedAt: revisionRequestedAt,
          },
          transaction,
        });
      }
      await participant.update(
        { status: "revision_required", completedAt: null },
        { transaction },
      );
      await current.update(
        {
          status: "revision_required",
          reviewNotes: revisionNotes,
          reviewedBy: req.user.id,
          reviewedAt: revisionRequestedAt,
        },
        { transaction },
      );
      await recordAuditEvent({
        sessionId: current.id,
        actorUserId: req.user.id,
        eventType: "revision_requested",
        previousData,
        newData: {
          status: "revision_required",
          targetStaffId: staffMember.id,
          targetStaffName: staffMember.name,
          itemIds,
          reviewNotes: revisionNotes,
          requestedAt: revisionRequestedAt,
        },
        transaction,
      });
      return current;
    });

    const data = await StockOpnameSession.findByPk(session.id, {
      include: buildSessionInclude(),
    });
    return res.json({ message: "Revisi penghitungan diminta.", data });
  } catch (error) {
    return handleError(res, error, "Gagal meminta revisi.");
  }
}

async function finalizeSession(req, res) {
  try {
    if (req.user.role !== "admin") {
      throw new ServiceError(403, "Hanya admin yang dapat memfinalisasi sesi.");
    }
    validateSessionId(req.params.sessionId);
    const result = await sequelize.transaction(async (transaction) => {
      const session = await StockOpnameSession.findByPk(req.params.sessionId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!session) {
        throw new ServiceError(404, "Sesi Stock Opname tidak ditemukan.");
      }
      if (session.status === "completed") {
        return { session, alreadyFinalized: true };
      }
      if (session.status === "cancelled") {
        throw new ServiceError(409, "Sesi yang dibatalkan tidak dapat difinalisasi.");
      }
      if (session.status !== "pending_review") {
        throw new ServiceError(
          409,
          "Sesi harus menunggu pemeriksaan sebelum difinalisasi.",
        );
      }

      const sessionItems = await StockOpnameItem.findAll({
        where: { sessionId: session.id },
        order: [["itemId", "ASC"]],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (
        sessionItems.length === 0 ||
        sessionItems.some(
          (sessionItem) =>
            !isCompleteCount(sessionItem) ||
            !["saved", "revised"].includes(sessionItem.taskStatus) ||
            sessionItem.taskStatus === "revision_required",
        )
      ) {
        throw new ServiceError(
          409,
          "Sesi belum memiliki hasil hitung lengkap dan tidak dapat difinalisasi.",
        );
      }

      const items = await Item.findAll({
        where: {
          id: { [Op.in]: sessionItems.map((sessionItem) => sessionItem.itemId) },
        },
        order: [["id", "ASC"]],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      const itemsById = new Map(items.map((item) => [item.id, item]));
      if (itemsById.size !== sessionItems.length) {
        throw new ServiceError(
          409,
          "Sebagian barang sesi sudah tidak tersedia. Stok tidak diubah.",
        );
      }

      for (const sessionItem of sessionItems) {
        const item = itemsById.get(sessionItem.itemId);
        const versionAtCount = Number(sessionItem.stockVersionAtCount);
        const currentVersion = Number(item.stockVersion);
        if (currentVersion < versionAtCount) {
          throw new ServiceError(
            409,
            `Versi stok ${item.name} tidak konsisten. Finalisasi dibatalkan.`,
          );
        }

        const movements = await StockMovement.findAll({
          where: {
            itemId: item.id,
            stockVersion: { [Op.gt]: versionAtCount },
          },
          attributes: ["stockVersion", "quantityDelta"],
          order: [["stockVersion", "ASC"]],
          transaction,
        });
        if (movements.length !== currentVersion - versionAtCount) {
          throw new ServiceError(
            409,
            `Riwayat perubahan stok ${item.name} tidak lengkap. Finalisasi dibatalkan tanpa mengubah stok.`,
          );
        }

        let movementDelta = 0;
        movements.forEach((movement, index) => {
          if (Number(movement.stockVersion) !== versionAtCount + index + 1) {
            throw new ServiceError(
              409,
              `Urutan riwayat stok ${item.name} tidak valid. Finalisasi dibatalkan.`,
            );
          }
          movementDelta += Number(movement.quantityDelta);
        });

        const expectedCurrentStock =
          Number(sessionItem.systemStockAtCount) + movementDelta;
        if (expectedCurrentStock !== Number(item.stock)) {
          throw new ServiceError(
            409,
            `Saldo stok ${item.name} tidak cocok dengan riwayat perubahan. Finalisasi dibatalkan.`,
          );
        }

        const finalStock = Number(sessionItem.physicalStock) + movementDelta;
        if (!Number.isInteger(finalStock) || finalStock < 0 || finalStock > MAX_STOCK) {
          throw new ServiceError(
            409,
            `Hasil rekonsiliasi ${item.name} berada di luar batas stok. Finalisasi dibatalkan.`,
          );
        }

        const stockBefore = Number(item.stock);
        const stockVersionBefore = Number(item.stockVersion);
        const quantityDelta = finalStock - stockBefore;
        await recordStockMovement({
          item,
          quantityDelta,
          sourceType: "stock_opname",
          sourceId: sessionItem.id,
          userId: req.user.id,
          transaction,
        });
        await recordAuditEvent({
          sessionId: session.id,
          stockOpnameItemId: sessionItem.id,
          itemId: item.id,
          actorUserId: req.user.id,
          eventType: "stock_adjusted",
          previousData: {
            stock: stockBefore,
            stockVersion: stockVersionBefore,
          },
          newData: {
            stock: finalStock,
            stockVersion: Number(item.stockVersion),
            quantityDelta,
            systemStockAtCount: Number(sessionItem.systemStockAtCount),
            physicalStock: Number(sessionItem.physicalStock),
            movementDelta,
            itemName: item.name,
          },
          transaction,
        });
      }

      const finalizedAt = new Date();
      await session.update(
        {
          status: "completed",
          finalizedBy: req.user.id,
          finalizedAt,
          reviewedBy: req.user.id,
          reviewedAt: finalizedAt,
        },
        { transaction },
      );
      await recordAuditEvent({
        sessionId: session.id,
        actorUserId: req.user.id,
        eventType: "session_finalized",
        previousData: { status: "pending_review" },
        newData: {
          status: "completed",
          finalizedAt,
          finalizedItemCount: sessionItems.length,
        },
        transaction,
      });
      return { session, alreadyFinalized: false };
    });

    const data = await StockOpnameSession.findByPk(result.session.id, {
      include: buildSessionInclude(),
    });
    return res.json({
      message: result.alreadyFinalized
        ? "Sesi ini sudah pernah difinalisasi; tidak ada perubahan stok tambahan."
        : "Sesi berhasil difinalisasi dan penyesuaian stok diterapkan.",
      data,
    });
  } catch (error) {
    return handleError(res, error, "Gagal memfinalisasi sesi.");
  }
}

async function cancelSession(req, res) {
  try {
    validateSessionId(req.params.sessionId);
    const session = await sequelize.transaction(async (transaction) => {
      const current = await StockOpnameSession.findByPk(req.params.sessionId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!current) {
        throw new ServiceError(404, "Sesi Stock Opname tidak ditemukan.");
      }
      if (current.status === "completed") {
        throw new ServiceError(409, "Sesi yang selesai tidak dapat dibatalkan.");
      }
      if (current.status === "cancelled") return current;
      const previousStatus = current.status;
      const cancelledAt = new Date();
      await current.update(
        {
          status: "cancelled",
          cancelledBy: req.user.id,
          cancelledAt,
        },
        { transaction },
      );
      await recordAuditEvent({
        sessionId: current.id,
        actorUserId: req.user.id,
        eventType: "session_cancelled",
        previousData: { status: previousStatus },
        newData: { status: "cancelled", cancelledAt },
        transaction,
      });
      return current;
    });

    const data = await StockOpnameSession.findByPk(session.id, {
      include: buildSessionInclude(),
    });
    return res.json({ message: "Sesi Stock Opname dibatalkan.", data });
  } catch (error) {
    return handleError(res, error, "Gagal membatalkan sesi.");
  }
}

module.exports = {
  getSessions,
  getStaffSummary,
  getFinalizedHistory,
  createSession,
  getSession,
  getAuditEvents,
  updateSession,
  updateAssignments,
  startSession,
  saveCount,
  submitForReview,
  requestRevision,
  finalizeSession,
  cancelSession,
};
