module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.addColumn(
        "items",
        "stockVersion",
        {
          type: Sequelize.INTEGER,
          allowNull: false,
          defaultValue: 0,
        },
        { transaction },
      );
      await queryInterface.sequelize.query(
        'ALTER TABLE "stock_opnames" DROP CONSTRAINT IF EXISTS "stock_opnames_itemId_fkey"',
        { transaction },
      );
      await queryInterface.sequelize.query(
        `ALTER TABLE "stock_opnames"
           ADD CONSTRAINT "stock_opnames_itemId_fkey"
           FOREIGN KEY ("itemId") REFERENCES "items" ("id")
           ON UPDATE CASCADE ON DELETE RESTRICT`,
        { transaction },
      );

      await queryInterface.createTable(
        "stock_movements",
        {
          id: {
            type: Sequelize.UUID,
            defaultValue: Sequelize.UUIDV4,
            allowNull: false,
            primaryKey: true,
          },
          itemId: {
            type: Sequelize.UUID,
            allowNull: false,
            references: { model: "items", key: "id" },
            onUpdate: "CASCADE",
            onDelete: "RESTRICT",
          },
          stockVersion: {
            type: Sequelize.INTEGER,
            allowNull: false,
          },
          quantityDelta: {
            type: Sequelize.INTEGER,
            allowNull: false,
          },
          stockBefore: {
            type: Sequelize.INTEGER,
            allowNull: false,
          },
          stockAfter: {
            type: Sequelize.INTEGER,
            allowNull: false,
          },
          sourceType: {
            type: Sequelize.STRING(40),
            allowNull: false,
          },
          sourceId: {
            type: Sequelize.UUID,
            allowNull: true,
          },
          userId: {
            type: Sequelize.UUID,
            allowNull: true,
            references: { model: "users", key: "id" },
            onUpdate: "CASCADE",
            onDelete: "SET NULL",
          },
          createdAt: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
          },
          updatedAt: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
          },
        },
        { transaction },
      );
      await queryInterface.addIndex(
        "stock_movements",
        ["itemId", "stockVersion"],
        {
          unique: true,
          name: "stock_movements_item_version_unique",
          transaction,
        },
      );
      await queryInterface.addIndex(
        "stock_movements",
        ["sourceType", "sourceId"],
        { name: "stock_movements_source_idx", transaction },
      );

      await queryInterface.createTable(
        "stock_opname_sessions",
        {
          id: {
            type: Sequelize.UUID,
            defaultValue: Sequelize.UUIDV4,
            allowNull: false,
            primaryKey: true,
          },
          sessionNumber: {
            type: Sequelize.STRING(32),
            allowNull: false,
            unique: true,
          },
          title: {
            type: Sequelize.STRING(150),
            allowNull: false,
          },
          opnameDate: {
            type: Sequelize.DATEONLY,
            allowNull: false,
          },
          scopeType: {
            type: Sequelize.STRING(20),
            allowNull: false,
          },
          status: {
            type: Sequelize.STRING(30),
            allowNull: false,
            defaultValue: "draft",
          },
          notes: {
            type: Sequelize.TEXT,
            allowNull: true,
          },
          reviewNotes: {
            type: Sequelize.TEXT,
            allowNull: true,
          },
          createdBy: {
            type: Sequelize.UUID,
            allowNull: false,
            references: { model: "users", key: "id" },
            onUpdate: "CASCADE",
            onDelete: "RESTRICT",
          },
          finalizedBy: {
            type: Sequelize.UUID,
            allowNull: true,
            references: { model: "users", key: "id" },
            onUpdate: "CASCADE",
            onDelete: "SET NULL",
          },
          finalizedAt: {
            type: Sequelize.DATE,
            allowNull: true,
          },
          cancelledBy: {
            type: Sequelize.UUID,
            allowNull: true,
            references: { model: "users", key: "id" },
            onUpdate: "CASCADE",
            onDelete: "SET NULL",
          },
          cancelledAt: {
            type: Sequelize.DATE,
            allowNull: true,
          },
          createdAt: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
          },
          updatedAt: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
          },
        },
        { transaction },
      );
      await queryInterface.addIndex(
        "stock_opname_sessions",
        ["status", "opnameDate"],
        { name: "stock_opname_sessions_status_date_idx", transaction },
      );

      await queryInterface.createTable(
        "stock_opname_items",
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
          itemId: {
            type: Sequelize.UUID,
            allowNull: false,
            references: { model: "items", key: "id" },
            onUpdate: "CASCADE",
            onDelete: "RESTRICT",
          },
          systemStock: {
            type: Sequelize.INTEGER,
            allowNull: false,
          },
          systemStockAtCount: {
            type: Sequelize.INTEGER,
            allowNull: true,
          },
          physicalStock: {
            type: Sequelize.INTEGER,
            allowNull: true,
          },
          difference: {
            type: Sequelize.INTEGER,
            allowNull: true,
          },
          stockVersionAtCount: {
            type: Sequelize.INTEGER,
            allowNull: true,
          },
          assignedUserId: {
            type: Sequelize.UUID,
            allowNull: true,
            references: { model: "users", key: "id" },
            onUpdate: "CASCADE",
            onDelete: "SET NULL",
          },
          countedByUserId: {
            type: Sequelize.UUID,
            allowNull: true,
            references: { model: "users", key: "id" },
            onUpdate: "CASCADE",
            onDelete: "SET NULL",
          },
          countedAt: {
            type: Sequelize.DATE,
            allowNull: true,
          },
          varianceReason: {
            type: Sequelize.STRING(150),
            allowNull: true,
          },
          notes: {
            type: Sequelize.TEXT,
            allowNull: true,
          },
          countStatus: {
            type: Sequelize.STRING(20),
            allowNull: false,
            defaultValue: "pending",
          },
          createdAt: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
          },
          updatedAt: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
          },
        },
        { transaction },
      );
      await queryInterface.addIndex(
        "stock_opname_items",
        ["sessionId", "itemId"],
        {
          unique: true,
          name: "stock_opname_items_session_item_unique",
          transaction,
        },
      );
      await queryInterface.addIndex(
        "stock_opname_items",
        ["assignedUserId", "sessionId"],
        { name: "stock_opname_items_assignee_session_idx", transaction },
      );

      await queryInterface.createTable(
        "stock_opname_participants",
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
          userId: {
            type: Sequelize.UUID,
            allowNull: false,
            references: { model: "users", key: "id" },
            onUpdate: "CASCADE",
            onDelete: "RESTRICT",
          },
          assignedAt: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
          },
          status: {
            type: Sequelize.STRING(20),
            allowNull: false,
            defaultValue: "active",
          },
          createdAt: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
          },
          updatedAt: {
            type: Sequelize.DATE,
            allowNull: false,
            defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
          },
        },
        { transaction },
      );
      await queryInterface.addIndex(
        "stock_opname_participants",
        ["sessionId", "userId"],
        {
          unique: true,
          name: "stock_opname_participants_session_user_unique",
          transaction,
        },
      );
      await queryInterface.addIndex(
        "stock_opname_participants",
        ["userId", "status"],
        { name: "stock_opname_participants_user_status_idx", transaction },
      );
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.dropTable("stock_opname_participants", {
        transaction,
      });
      await queryInterface.dropTable("stock_opname_items", { transaction });
      await queryInterface.dropTable("stock_opname_sessions", { transaction });
      await queryInterface.dropTable("stock_movements", { transaction });
      await queryInterface.removeColumn("items", "stockVersion", {
        transaction,
      });
      await queryInterface.sequelize.query(
        'ALTER TABLE "stock_opnames" DROP CONSTRAINT IF EXISTS "stock_opnames_itemId_fkey"',
        { transaction },
      );
      await queryInterface.sequelize.query(
        `ALTER TABLE "stock_opnames"
           ADD CONSTRAINT "stock_opnames_itemId_fkey"
           FOREIGN KEY ("itemId") REFERENCES "items" ("id")
           ON UPDATE CASCADE ON DELETE CASCADE`,
        { transaction },
      );
    });
  },
};
