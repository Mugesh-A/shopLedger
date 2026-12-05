var config = require('../config');

function find(products, id) {
  for (var i = 0; i < products.length; i++) {
    if (products[i].id == id) return products[i];
  }
  return null;
}

exports.find = find;

// Vikram (2021-06): sellable stock excludes units held for wholesale quotes
function getSellableStock(product) {
  if (!product) return 0;
  var reserved = Number(product.reserved || 0);
  return Math.max(0, Number(product.stock || 0) - reserved);
}

exports.getSellableStock = getSellableStock;

// returns {ok: true} or {ok: false, msg: '...'}
exports.check = function (products, items) {
  for (var i = 0; i < items.length; i++) {
    var p = find(products, items[i].id);
    if (!p) return { ok: false, msg: 'Unknown product ' + items[i].id };

    var sellable = getSellableStock(p);
    // A sale may use all sellable units, but must not exceed them.
    if (items[i].qty > sellable) {
      return {
        ok: false,
        msg: p.name + ' is out of stock (' + sellable + ' sellable available)'
      };
    }
  }

  // Multiple request lines for one product must fit within the same stock.
  for (var j = 0; j < items.length; j++) {
    var totalQty = Number(items[j].qty);
    for (var k = 0; k < j; k++) {
      if (items[k].id == items[j].id) {
        totalQty += Number(items[k].qty);
      }
    }
    var product = find(products, items[j].id);
    if (product && totalQty > getSellableStock(product)) {
      return {
        ok: false,
        msg: product.name + ' is out of stock (' + getSellableStock(product) + ' sellable available)'
      };
    }
  }
  return { ok: true };
};

// Deducts committed order quantities from physical stock
exports.reserve = function (products, items) {
  for (var i = 0; i < items.length; i++) {
    var p = find(products, items[i].id);
    if (p) {
      p.stock -= Number(items[i].qty);
    }
  }
};

// Returns committed order quantities to stock, or releases a held productId quantity.
exports.release = function (products, items) {
  for (var i = 0; i < items.length; i++) {
    var hasOrderId = items[i].id != null;
    var p = find(products, hasOrderId ? items[i].id : items[i].productId);
    if (!p) continue;
    if (hasOrderId) {
      p.stock = Number(p.stock || 0) + Number(items[i].qty);
    } else {
      p.reserved = Math.max(0, (p.reserved || 0) - Number(items[i].qty));
    }
  }
};

exports.summarize = function (products) {
  var totalSkus = products.length;
  var outOfStockCount = 0;
  var lowStockCount = 0;
  var totalValuation = 0;

  for (var i = 0; i < products.length; i++) {
    var p = products[i];
    var sellable = getSellableStock(p);
    var reorder = p.reorderLevel || config.inventory.defaultReorderLevel;

    totalValuation += Number(p.stock || 0) * Number(p.price || 0);
    if (sellable === 0) {
      outOfStockCount++;
    } else if (sellable <= reorder) {
      lowStockCount++;
    }
  }

  return {
    totalSkus: totalSkus,
    outOfStockCount: outOfStockCount,
    lowStockCount: lowStockCount,
    totalValuation: Math.round(totalValuation * 100) / 100
  };
};
