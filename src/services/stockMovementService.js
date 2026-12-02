const { StockMovement } = require("../../models");

const MAX_STOCK = 2147483647;

async function recordStockMovement({
  item,
  quantityDelta,
  sourceType,
  sourceId = null,
  userId = null,
  transaction,
}) {
  if (!transaction) {
    throw new Error("Stock movements require a database transaction");
  }
  if (!Number.isInteger(quantityDelta)) {
    throw new Error("Stock movement quantity must be an integer");
  }
  if (quantityDelta === 0) return null;

  const stockBefore = Number(item.stock);
  const stockVersion = Number(item.stockVersion);
  const stockAfter = stockBefore + quantityDelta;

  if (
    !Number.isInteger(stockBefore) ||
    !Number.isInteger(stockVersion) ||
    stockVersion < 0 ||
    stockAfter < 0 ||
    stockAfter > MAX_STOCK
  ) {
    throw new Error("Stock movement would create an invalid stock balance");
  }

  const nextVersion = stockVersion + 1;
  if (nextVersion > MAX_STOCK) {
    throw new Error("Stock movement version reached its maximum value");
  }
  await item.update(
    { stock: stockAfter, stockVersion: nextVersion },
    { transaction },
  );
  return StockMovement.create(
    {
      itemId: item.id,
      stockVersion: nextVersion,
      quantityDelta,
      stockBefore,
      stockAfter,
      sourceType,
      sourceId,
      userId,
    },
    { transaction },
  );
}

module.exports = { recordStockMovement };
