import { CartItem, InventoryItem, Recipe } from '../types/pos';

export function formatCurrency(amount: number, symbol = '₹'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${symbol}${safe.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatCompactCurrency(amount: number, symbol = '₹'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (safe >= 100000) return `${symbol}${(safe / 100000).toFixed(2)}L`;
  if (safe >= 1000) return `${symbol}${(safe / 1000).toFixed(1)}K`;
  return `${symbol}${safe.toFixed(0)}`;
}

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTimeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ${mins % 60}m`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function minutesElapsed(iso?: string): number {
  if (!iso) return 0;
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function calculateCartTotals(
  items: CartItem[],
  orderDiscountType: 'percent' | 'flat',
  orderDiscountValue: number
) {
  let subtotal = 0;
  let itemDiscountTotal = 0;
  let taxTotal = 0;

  for (const item of items) {
    const unitPrice = item.price + (item.customizationPrice || 0);
    const gross = unitPrice * item.quantity;
    subtotal += gross;
    const itemDisc =
      item.discountType === 'percent'
        ? (gross * (item.discountValue || 0)) / 100
        : Math.min(gross, item.discountValue || 0);
    itemDiscountTotal += itemDisc;
  }

  const afterItemDisc = Math.max(0, subtotal - itemDiscountTotal);
  const orderDisc =
    orderDiscountType === 'percent'
      ? (afterItemDisc * (orderDiscountValue || 0)) / 100
      : Math.min(afterItemDisc, orderDiscountValue || 0);

  const discountTotal = itemDiscountTotal + orderDisc;
  const taxableRatio = afterItemDisc > 0 ? Math.max(0, afterItemDisc - orderDisc) / afterItemDisc : 1;

  for (const item of items) {
    const unitPrice = item.price + (item.customizationPrice || 0);
    const gross = unitPrice * item.quantity;
    const itemDisc =
      item.discountType === 'percent'
        ? (gross * (item.discountValue || 0)) / 100
        : Math.min(gross, item.discountValue || 0);
    const netItem = Math.max(0, gross - itemDisc) * taxableRatio;
    taxTotal += (netItem * item.gstRate) / 100;
  }

  const grandTotal = Math.max(0, subtotal - discountTotal + taxTotal);
  return {
    subtotal: Number(subtotal.toFixed(2)),
    discountTotal: Number(discountTotal.toFixed(2)),
    taxTotal: Number(taxTotal.toFixed(2)),
    grandTotal: Number(grandTotal.toFixed(2)),
  };
}

/** Converts recipe ingredient quantity into inventory item's base unit to compute exact cost & deduction */
export function convertQuantityToInventoryUnit(
  qty: number,
  fromUnit: string,
  toUnit: string
): number {
  if (fromUnit === toUnit) return qty;
  if (fromUnit === 'g' && toUnit === 'kg') return qty / 1000;
  if (fromUnit === 'kg' && toUnit === 'g') return qty * 1000;
  if (fromUnit === 'ml' && toUnit === 'L') return qty / 1000;
  if (fromUnit === 'L' && toUnit === 'ml') return qty * 1000;
  return qty;
}

export function calculateRecipeCost(
  recipe: Recipe | undefined,
  inventory: InventoryItem[]
): { ingredientCost: number; prepCost: number; totalCost: number } {
  if (!recipe) return { ingredientCost: 0, prepCost: 0, totalCost: 0 };
  let totalIngredientCost = 0;
  for (const ing of recipe.ingredients) {
    const inv = inventory.find((i) => i.id === ing.itemId);
    if (!inv) continue;
    const convertedQty = convertQuantityToInventoryUnit(ing.quantity, ing.unit, inv.unit);
    totalIngredientCost += convertedQty * inv.purchasePrice;
  }
  const yieldDivisor = recipe.yieldQty > 0 ? recipe.yieldQty : 1;
  const perUnitIngredient = totalIngredientCost / yieldDivisor;
  const perUnitPrep = recipe.prepCost / yieldDivisor;
  return {
    ingredientCost: Number(perUnitIngredient.toFixed(2)),
    prepCost: Number(perUnitPrep.toFixed(2)),
    totalCost: Number((perUnitIngredient + perUnitPrep).toFixed(2)),
  };
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
