import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  PauseCircle,
  Flame,
  Save,
  CreditCard,
  Smartphone,
  Banknote,
  Split,
  SlidersHorizontal,
  UserPlus,
  Clock,
  Tag,
} from 'lucide-react';
import { usePos } from '../context/PosContext';
import { Badge, FoodTypeIndicator, Modal } from '../components/ui';
import { InvoiceModal } from '../components/InvoiceModal';
import { Order, OrderType, PaymentMethod, Product } from '../types/pos';
import { calculateCartTotals, formatCurrency, formatTimeAgo } from '../utils/format';

export const PosBillingPage: React.FC = () => {
  const {
    state,
    draftCart,
    setDraftCart,
    addToCart,
    updateCartQty,
    updateCartItemDiscount,
    updateCartItemNotes,
    removeCartItem,
    clearCart,
    holdCurrentCart,
    resumeHoldOrder,
    deleteHoldOrder,
    sendKotFromCart,
    saveOrderFromCart,
    processOrderPayment,
    saveCustomer,
  } = usePos();

  const sym = state.settings.currencySymbol;
  const activeOutlet =
    state.outlets.find((o) => o.id === state.activeOutletId) || state.outlets[0];

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [foodFilter, setFoodFilter] = useState<'all' | 'veg' | 'non-veg'>('all');
  const [search, setSearch] = useState('');

  // Customization Modal
  const [customProduct, setCustomProduct] = useState<Product | null>(null);
  const [selectedCustomIdx, setSelectedCustomIdx] = useState(0);
  const [customNotes, setCustomNotes] = useState('');

  // Item Discount/Note Edit Modal
  const [editingCartItemId, setEditingCartItemId] = useState<string | null>(null);

  // Hold Orders Drawer/Modal
  const [holdModalOpen, setHoldModalOpen] = useState(false);

  // Quick Add Customer Modal
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');

  // Payment Modal
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('UPI');
  const [splitCash, setSplitCash] = useState(0);
  const [splitUpi, setSplitUpi] = useState(0);
  const [splitCard, setSplitCard] = useState(0);

  // Invoice Modal after payment
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  const categories = useMemo(() => {
    const cats = Array.from(new Set(state.products.map((p) => p.category)));
    return ['All', ...cats];
  }, [state.products]);

  const filteredProducts = useMemo(() => {
    return state.products.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (foodFilter !== 'all' && p.foodType !== foodFilter) return false;
      if (
        search.trim() &&
        !p.name.toLowerCase().includes(search.toLowerCase()) &&
        !p.sku.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [state.products, selectedCategory, foodFilter, search]);

  const totals = useMemo(
    () =>
      calculateCartTotals(
        draftCart.items,
        draftCart.orderDiscountType,
        draftCart.orderDiscountValue
      ),
    [draftCart]
  );

  const handleProductClick = (product: Product) => {
    if (!product.available) return;
    if (product.customizations && product.customizations.length > 0) {
      setCustomProduct(product);
      setSelectedCustomIdx(0);
      setCustomNotes('');
    } else {
      addToCart(product);
    }
  };

  const openPaymentModal = () => {
    if (draftCart.items.length === 0) return;
    setPayMethod('UPI');
    setSplitCash(Math.floor(totals.grandTotal / 2));
    setSplitUpi(Number((totals.grandTotal - Math.floor(totals.grandTotal / 2)).toFixed(2)));
    setSplitCard(0);
    setPaymentModalOpen(true);
  };

  const handleConfirmPayment = () => {
    const split =
      payMethod === 'Split'
        ? { cash: splitCash, upi: splitUpi, card: splitCard }
        : undefined;
    const paid = processOrderPayment('draft', payMethod, split);
    setPaymentModalOpen(false);
    if (paid) {
      setInvoiceOrder(paid);
    }
  };

  const editingItem = draftCart.items.find((i) => i.cartItemId === editingCartItemId);

  return (
    <div className="flex flex-col lg:flex-row gap-5 lg:h-[calc(100vh-6.5rem)]">
      {/* LEFT SECTION: Menu Categories, Search & Touchscreen Product Grid */}
      <div className="flex-1 flex flex-col min-w-0 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        {/* Search & Veg Filter Bar */}
        <div className="p-4 border-b border-slate-100 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search dishes by name or SKU..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#D6883B]/40 focus:bg-white"
              />
            </div>

            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl shrink-0">
              {(['all', 'veg', 'non-veg'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFoodFilter(f)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                    foodFilter === f
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {f === 'all' ? 'All' : f === 'veg' ? 'Veg' : 'Non-Veg'}
                </button>
              ))}
            </div>

            {state.holdOrders.length > 0 && (
              <button
                onClick={() => setHoldModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold shrink-0"
              >
                <Clock className="w-4 h-4" />
                Held ({state.holdOrders.length})
              </button>
            )}
          </div>

          {/* Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                  selectedCategory === cat
                    ? 'bg-[#26190B] text-[#D6883B] shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Product Cards Grid */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5 content-start bg-[#F8F7F4]/50">
          {filteredProducts.map((product) => (
            <button
              key={product.id}
              onClick={() => handleProductClick(product)}
              disabled={!product.available}
              className={`group text-left bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-sm transition flex flex-col ${
                product.available
                  ? 'hover:border-[#D6883B] hover:shadow-md active:scale-[0.98]'
                  : 'opacity-55 cursor-not-allowed'
              }`}
            >
              <div className="relative h-28 w-full bg-slate-100 overflow-hidden">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-2 left-2 bg-white/95 p-1 rounded-md shadow-sm">
                  <FoodTypeIndicator type={product.foodType} />
                </div>
                {!product.available ? (
                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold">
                    Out of Stock
                  </span>
                ) : (
                  product.customizations &&
                  product.customizations.length > 0 && (
                    <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-slate-900/75 text-white text-[10px] font-medium">
                      Customizable
                    </span>
                  )
                )}
              </div>
              <div className="p-3 flex-1 flex flex-col justify-between w-full">
                <div>
                  <div className="text-xs font-semibold text-slate-900 line-clamp-2 leading-snug">
                    {product.name}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{product.category}</div>
                </div>
                <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-100">
                  <span className="text-sm font-bold text-[#9E5316]">
                    {formatCurrency(product.price, sym)}
                  </span>
                  <span className="w-7 h-7 rounded-lg bg-[#FDF6EE] text-[#9E5316] group-hover:bg-[#9E5316] group-hover:text-white flex items-center justify-center transition">
                    <Plus className="w-4 h-4" />
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* RIGHT SECTION: Active Bill / Cart & Checkout */}
      <div className="w-full lg:w-[420px] xl:w-[450px] shrink-0 bg-white rounded-2xl border border-slate-200/80 shadow-sm flex flex-col overflow-hidden">
        {/* Order Type Selector + Table / Customer */}
        <div className="p-4 border-b border-slate-100 space-y-3">
          <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
            {(['Dine-In', 'Takeaway', 'Delivery'] as OrderType[]).map((type) => (
              <button
                key={type}
                onClick={() =>
                  setDraftCart((prev) => ({
                    ...prev,
                    orderType: type,
                    tableId: type === 'Dine-In' ? prev.tableId : undefined,
                  }))
                }
                className={`py-2 rounded-lg text-xs font-semibold transition ${
                  draftCart.orderType === type
                    ? 'bg-[#9E5316] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {draftCart.orderType === 'Dine-In' && (
              <select
                value={draftCart.tableId || ''}
                onChange={(e) =>
                  setDraftCart((prev) => ({ ...prev, tableId: e.target.value || undefined }))
                }
                className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#9E5316]"
              >
                <option value="">Select Table...</option>
                {state.tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.number} ({t.zone}) • {t.status}
                  </option>
                ))}
              </select>
            )}

            <div className={`flex gap-1.5 ${draftCart.orderType !== 'Dine-In' ? 'col-span-2' : ''}`}>
              <select
                value={draftCart.customerId || ''}
                onChange={(e) =>
                  setDraftCart((prev) => ({ ...prev, customerId: e.target.value || undefined }))
                }
                className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#9E5316]"
              >
                <option value="">Walk-in Guest</option>
                {state.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.loyaltyPoints} pts)
                  </option>
                ))}
              </select>
              <button
                onClick={() => setCustomerModalOpen(true)}
                title="Add New Customer"
                className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 shrink-0"
              >
                <UserPlus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {draftCart.items.length === 0 ? (
            <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center px-6 py-8">
              <div className="w-12 h-12 rounded-2xl bg-[#FDF6EE] text-[#9E5316] flex items-center justify-center mb-3">
                <Tag className="w-6 h-6" />
              </div>
              <div className="text-sm font-semibold text-slate-800">Cart is Empty</div>
              <p className="text-xs text-slate-400 mt-1">
                Tap any menu item on the left to start billing or select a table.
              </p>
            </div>
          ) : (
            draftCart.items.map((item) => {
              const unit = item.price + (item.customizationPrice || 0);
              const lineTotal = unit * item.quantity;
              return (
                <div
                  key={item.cartItemId}
                  className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <div className="mt-0.5">
                        <FoodTypeIndicator type={item.foodType} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 leading-snug">
                          {item.name}
                        </div>
                        {item.customization && (
                          <div className="text-[11px] text-[#9E5316]">{item.customization}</div>
                        )}
                        {item.notes && (
                          <div className="text-[11px] text-slate-500 italic">"{item.notes}"</div>
                        )}
                        {item.discountValue > 0 && (
                          <Badge variant="success" className="mt-1">
                            Disc:{' '}
                            {item.discountType === 'percent'
                              ? `${item.discountValue}%`
                              : formatCurrency(item.discountValue, sym)}
                          </Badge>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold text-slate-900">
                        {formatCurrency(lineTotal, sym)}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {formatCurrency(unit, sym)} ea
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => updateCartQty(item.cartItemId, -1)}
                        className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center text-xs font-bold">{item.quantity}</span>
                      <button
                        onClick={() => updateCartQty(item.cartItemId, 1)}
                        className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center hover:bg-slate-100"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setEditingCartItemId(item.cartItemId)}
                        className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-medium text-slate-600 hover:text-[#9E5316] flex items-center gap-1"
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        Note/Disc
                      </button>
                      <button
                        onClick={() => removeCartItem(item.cartItemId)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Totals & Order-Level Discount */}
        <div className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-slate-600 font-medium">Order Discount</span>
            <div className="flex items-center gap-1.5">
              <select
                value={draftCart.orderDiscountType}
                onChange={(e) =>
                  setDraftCart((prev) => ({
                    ...prev,
                    orderDiscountType: e.target.value as 'percent' | 'flat',
                  }))
                }
                className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs"
              >
                <option value="percent">%</option>
                <option value="flat">{sym}</option>
              </select>
              <input
                type="number"
                min={0}
                value={draftCart.orderDiscountValue || ''}
                placeholder="0"
                onChange={(e) =>
                  setDraftCart((prev) => ({
                    ...prev,
                    orderDiscountValue: Math.max(0, Number(e.target.value)),
                  }))
                }
                className="w-16 px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs text-right"
              />
            </div>
          </div>

          <div className="space-y-1 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatCurrency(totals.subtotal, sym)}</span>
            </div>
            {totals.discountTotal > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Discount</span>
                <span>-{formatCurrency(totals.discountTotal, sym)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>GST Tax</span>
              <span>{formatCurrency(totals.taxTotal, sym)}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-slate-900 pt-1.5 border-t border-slate-200">
              <span>Grand Total</span>
              <span className="text-[#9E5316]">{formatCurrency(totals.grandTotal, sym)}</span>
            </div>
          </div>

          {/* POS Action Buttons */}
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => holdCurrentCart()}
              disabled={draftCart.items.length === 0}
              className="py-2 px-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1"
            >
              <PauseCircle className="w-3.5 h-3.5" />
              Hold
            </button>
            <button
              onClick={saveOrderFromCart}
              disabled={draftCart.items.length === 0}
              className="py-2 px-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1"
            >
              <Save className="w-3.5 h-3.5" />
              Save
            </button>
            <button
              onClick={clearCart}
              disabled={draftCart.items.length === 0}
              className="py-2 px-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-40 text-xs font-semibold text-rose-700 flex items-center justify-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={sendKotFromCart}
              disabled={draftCart.items.length === 0}
              className="py-3 rounded-xl bg-[#26190B] hover:bg-slate-900 disabled:opacity-40 text-[#D6883B] text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition"
            >
              <Flame className="w-4 h-4" />
              Send KOT
            </button>
            <button
              onClick={openPaymentModal}
              disabled={draftCart.items.length === 0}
              className="py-3 rounded-xl bg-[#9E5316] hover:bg-[#864511] disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition"
            >
              <CreditCard className="w-4 h-4" />
              Proceed to Payment
            </button>
          </div>
        </div>
      </div>

      {/* Item Customization Modal */}
      <Modal
        open={Boolean(customProduct)}
        onClose={() => setCustomProduct(null)}
        title={customProduct?.name || 'Customize Item'}
        subtitle="Select variant / add-on and kitchen instructions"
        size="sm"
        footer={
          <>
            <button
              onClick={() => setCustomProduct(null)}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (!customProduct) return;
                const opt = customProduct.customizations?.[selectedCustomIdx];
                addToCart(customProduct, opt, customNotes.trim() || undefined);
                setCustomProduct(null);
              }}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#9E5316] text-white"
            >
              Add to Cart
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700">Options & Add-ons</label>
            <div className="space-y-2">
              {customProduct?.customizations?.map((opt, idx) => (
                <label
                  key={opt.name}
                  className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer ${
                    selectedCustomIdx === idx
                      ? 'border-[#9E5316] bg-[#FDF6EE]'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      checked={selectedCustomIdx === idx}
                      onChange={() => setSelectedCustomIdx(idx)}
                      className="accent-[#9E5316]"
                    />
                    <span className="text-xs font-medium text-slate-800">{opt.name}</span>
                  </div>
                  <span className="text-xs font-semibold text-slate-700">
                    {opt.priceDelta > 0 ? `+${formatCurrency(opt.priceDelta, sym)}` : 'Included'}
                  </span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Special Kitchen Instructions
            </label>
            <input
              type="text"
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              placeholder="e.g., Less spicy, extra crispy, no coriander..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
        </div>
      </Modal>

      {/* Edit Cart Item Discount & Notes */}
      <Modal
        open={Boolean(editingItem)}
        onClose={() => setEditingCartItemId(null)}
        title={`Edit ${editingItem?.name || ''}`}
        size="sm"
        footer={
          <button
            onClick={() => setEditingCartItemId(null)}
            className="px-4 py-2 rounded-lg bg-[#9E5316] text-white text-xs font-semibold"
          >
            Done
          </button>
        }
      >
        {editingItem && (
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Special Instructions
              </label>
              <input
                type="text"
                value={editingItem.notes || ''}
                onChange={(e) => updateCartItemNotes(editingItem.cartItemId, e.target.value)}
                placeholder="Kitchen notes..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">
                Item-Level Discount
              </label>
              <div className="flex gap-2">
                <select
                  value={editingItem.discountType}
                  onChange={(e) =>
                    updateCartItemDiscount(
                      editingItem.cartItemId,
                      e.target.value as 'percent' | 'flat',
                      editingItem.discountValue
                    )
                  }
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                >
                  <option value="percent">Percent (%)</option>
                  <option value="flat">Flat ({sym})</option>
                </select>
                <input
                  type="number"
                  min={0}
                  value={editingItem.discountValue}
                  onChange={(e) =>
                    updateCartItemDiscount(
                      editingItem.cartItemId,
                      editingItem.discountType,
                      Number(e.target.value)
                    )
                  }
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Held Orders Modal */}
      <Modal
        open={holdModalOpen}
        onClose={() => setHoldModalOpen(false)}
        title="Held Orders"
        subtitle="Resume any paused customer cart"
        size="md"
      >
        <div className="space-y-3">
          {state.holdOrders.map((h) => (
            <div
              key={h.id}
              className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50"
            >
              <div>
                <div className="text-sm font-semibold text-slate-900">{h.label}</div>
                <div className="text-xs text-slate-500">
                  {h.items.length} items • Held {formatTimeAgo(h.savedAt)}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    resumeHoldOrder(h.id);
                    setHoldModalOpen(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#9E5316] text-white text-xs font-semibold"
                >
                  Resume
                </button>
                <button
                  onClick={() => deleteHoldOrder(h.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </Modal>

      {/* Quick Add Customer Modal */}
      <Modal
        open={customerModalOpen}
        onClose={() => setCustomerModalOpen(false)}
        title="Quick Add Customer"
        size="sm"
        footer={
          <>
            <button
              onClick={() => setCustomerModalOpen(false)}
              className="px-4 py-2 text-xs rounded-lg border border-slate-200"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (!newCustName.trim()) return;
                const created = saveCustomer({
                  name: newCustName.trim(),
                  phone: newCustPhone.trim() || '+91 90000 00000',
                  email: '',
                  address: '',
                  totalOrders: 0,
                  totalSpent: 0,
                  lastPurchase: new Date().toISOString(),
                  loyaltyPoints: 0,
                });
                setDraftCart((prev) => ({ ...prev, customerId: created.id }));
                setNewCustName('');
                setNewCustPhone('');
                setCustomerModalOpen(false);
              }}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#9E5316] text-white"
            >
              Save & Select
            </button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Full Name</label>
            <input
              type="text"
              value={newCustName}
              onChange={(e) => setNewCustName(e.target.value)}
              placeholder="Guest name"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Mobile Number
            </label>
            <input
              type="text"
              value={newCustPhone}
              onChange={(e) => setNewCustPhone(e.target.value)}
              placeholder="+91 98..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>
        </div>
      </Modal>

      {/* Payment Modal */}
      <Modal
        open={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        title="Settle Bill & Generate Invoice"
        subtitle={`Payable Amount: ${formatCurrency(totals.grandTotal, sym)}`}
        size="md"
        footer={
          <>
            <button
              onClick={() => setPaymentModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmPayment}
              className="px-5 py-2.5 text-xs font-bold rounded-xl bg-[#9E5316] hover:bg-[#864511] text-white"
            >
              Confirm Payment ({formatCurrency(totals.grandTotal, sym)})
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="bg-[#FDF6EE] border border-[#EED6BC] rounded-xl p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-600">Total Bill Amount</div>
              <div className="text-2xl font-bold text-[#9E5316]">
                {formatCurrency(totals.grandTotal, sym)}
              </div>
            </div>
            <Badge variant="caramel">{draftCart.orderType}</Badge>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-2">
              Select Payment Method
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(
                [
                  { id: 'Cash', icon: Banknote },
                  { id: 'UPI', icon: Smartphone },
                  { id: 'Card', icon: CreditCard },
                  { id: 'Split', icon: Split },
                ] as const
              ).map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    onClick={() => setPayMethod(m.id)}
                    className={`p-3.5 rounded-xl border flex flex-col items-center gap-1.5 text-xs font-semibold transition ${
                      payMethod === m.id
                        ? 'border-[#9E5316] bg-[#FDF6EE] text-[#9E5316]'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {m.id}
                  </button>
                );
              })}
            </div>
          </div>

          {payMethod === 'Split' && (
            <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <label className="text-[11px] font-medium text-slate-600 block mb-1">
                  Cash ({sym})
                </label>
                <input
                  type="number"
                  value={splitCash}
                  onChange={(e) => setSplitCash(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-slate-600 block mb-1">
                  UPI ({sym})
                </label>
                <input
                  type="number"
                  value={splitUpi}
                  onChange={(e) => setSplitUpi(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-medium text-slate-600 block mb-1">
                  Card ({sym})
                </label>
                <input
                  type="number"
                  value={splitCard}
                  onChange={(e) => setSplitCard(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                />
              </div>
            </div>
          )}

          <div className="text-xs text-slate-500">
            Policy: <span className="font-semibold text-slate-700">
              {state.settings.inventoryDeductionPolicy === 'on_payment'
                ? 'Recipe ingredients will automatically deduct from inventory upon payment.'
                : state.settings.inventoryDeductionPolicy === 'on_kot'
                ? 'Inventory is deducted when KOT is sent to kitchen.'
                : 'Manual inventory deduction configured.'}
            </span>
          </div>
        </div>
      </Modal>

      {/* Post-Payment Invoice Preview Modal */}
      <InvoiceModal
        open={Boolean(invoiceOrder)}
        onClose={() => setInvoiceOrder(null)}
        order={invoiceOrder}
        settings={state.settings}
        outlet={activeOutlet}
      />
    </div>
  );
};
