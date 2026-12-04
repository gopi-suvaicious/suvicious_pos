import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  PosAppState,
  Product,
  Recipe,
  InventoryItem,
  StockMovement,
  StockMovementType,
  Order,
  OrderType,
  OrderStatus,
  PaymentMethod,
  KOTTicket,
  KOTStatus,
  CartItem,
  TableItem,
  TableStatus,
  Supplier,
  PurchaseOrder,
  PurchaseOrderStatus,
  Customer,
  Expense,
  StaffMember,
  RoleName,
  PermissionKey,
  SettingsState,
  Outlet,
} from '../types/pos';
import { INITIAL_SEED_STATE } from '../data/seedData';
import {
  calculateCartTotals,
  convertQuantityToInventoryUnit,
  generateId,
} from '../utils/format';
import { ToastContainer, ToastItem } from '../components/ui';

const STORAGE_KEY = 'savora_pos_state_v1';

export interface PosDraftCart {
  editingOrderId?: string;
  orderType: OrderType;
  tableId?: string;
  customerId?: string;
  items: CartItem[];
  orderDiscountType: 'percent' | 'flat';
  orderDiscountValue: number;
}

const EMPTY_DRAFT: PosDraftCart = {
  orderType: 'Dine-In',
  items: [],
  orderDiscountType: 'percent',
  orderDiscountValue: 0,
};

interface PosContextValue {
  state: PosAppState;
  draftCart: PosDraftCart;
  setDraftCart: React.Dispatch<React.SetStateAction<PosDraftCart>>;
  addToast: (message: string, type?: ToastItem['type']) => void;
  // Outlet & User
  setActiveOutlet: (outletId: string) => void;
  setActiveUser: (staffId: string) => void;
  // POS Cart helpers
  addToCart: (product: Product, customization?: { name: string; priceDelta: number }, notes?: string) => void;
  updateCartQty: (cartItemId: string, delta: number) => void;
  updateCartItemDiscount: (cartItemId: string, type: 'percent' | 'flat', value: number) => void;
  updateCartItemNotes: (cartItemId: string, notes: string) => void;
  removeCartItem: (cartItemId: string) => void;
  clearCart: () => void;
  loadTableIntoCart: (tableId: string) => void;
  repeatCustomerOrder: (customerId: string) => boolean;
  // Order & KOT & Payment workflow
  holdCurrentCart: (label?: string) => void;
  resumeHoldOrder: (holdId: string) => void;
  deleteHoldOrder: (holdId: string) => void;
  sendKotFromCart: () => Order | null;
  saveOrderFromCart: () => Order | null;
  processOrderPayment: (
    orderOrDraft: Order | 'draft',
    method: PaymentMethod,
    splitBreakdown?: { cash: number; upi: number; card: number }
  ) => Order | null;
  updateOrderStatus: (orderId: string, status: OrderStatus, cancelReason?: string) => void;
  updateKotStatus: (kotId: string, status: KOTStatus) => void;
  // Tables
  updateTableStatus: (tableId: string, status: TableStatus, reservedFor?: string) => void;
  // Catalogue
  saveProduct: (product: Omit<Product, 'id'> & { id?: string }) => Product;
  deleteProduct: (productId: string) => void;
  // Recipes
  saveRecipe: (recipe: Omit<Recipe, 'id'> & { id?: string }) => Recipe;
  deleteRecipe: (recipeId: string) => void;
  // Inventory
  saveInventoryItem: (item: Omit<InventoryItem, 'id'> & { id?: string }) => InventoryItem;
  deleteInventoryItem: (itemId: string) => void;
  recordStockMovement: (
    itemId: string,
    type: StockMovementType,
    quantity: number,
    reason: string,
    referenceId?: string
  ) => void;
  // Purchasing & Suppliers
  saveSupplier: (supplier: Omit<Supplier, 'id'> & { id?: string }) => Supplier;
  deleteSupplier: (supplierId: string) => void;
  recordSupplierPayment: (supplierId: string, amount: number) => void;
  createPurchaseOrder: (po: Omit<PurchaseOrder, 'id' | 'poNumber'>) => PurchaseOrder;
  advancePurchaseOrderStatus: (poId: string, nextStatus: PurchaseOrderStatus) => void;
  // Customers
  saveCustomer: (customer: Omit<Customer, 'id'> & { id?: string }) => Customer;
  deleteCustomer: (customerId: string) => void;
  // Expenses
  saveExpense: (expense: Omit<Expense, 'id'> & { id?: string }) => Expense;
  deleteExpense: (expenseId: string) => void;
  // Staff & Roles
  saveStaffMember: (member: Omit<StaffMember, 'id'> & { id?: string }) => StaffMember;
  deleteStaffMember: (staffId: string) => void;
  toggleRolePermission: (role: RoleName, perm: PermissionKey) => void;
  // Settings & Outlets
  updateSettings: (partial: Partial<SettingsState>) => void;
  saveOutlet: (outlet: Omit<Outlet, 'id'> & { id?: string }) => void;
  resetDemoData: () => void;
}

const PosContext = createContext<PosContextValue | null>(null);

export const PosProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PosAppState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw) as PosAppState;
      }
    } catch {
      // Fallback to initial seed state
    }
    return INITIAL_SEED_STATE;
  });

  const [draftCart, setDraftCart] = useState<PosDraftCart>(EMPTY_DRAFT);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota issues
    }
  }, [state]);

  const addToast = useCallback((message: string, type: ToastItem['type'] = 'success') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const currentActorName =
    state.staff.find((s) => s.id === state.activeUserId)?.name || 'Vikramaditya Rao';

  const appendActivity = (
    prev: PosAppState,
    message: string,
    module: string
  ): PosAppState['activities'] => [
    {
      id: generateId('act'),
      timestamp: new Date().toISOString(),
      message,
      module,
      actor: currentActorName,
    },
    ...prev.activities.slice(0, 29),
  ];

  /** Deducts recipe ingredients for an order from inventory and returns updated inventory + movements */
  const applyRecipeDeduction = (
    order: Order,
    currentState: PosAppState
  ): { inventory: InventoryItem[]; movements: StockMovement[]; deductedAny: boolean } => {
    if (order.inventoryDeducted) {
      return {
        inventory: currentState.inventory,
        movements: currentState.stockMovements,
        deductedAny: false,
      };
    }

    const updatedInventory = currentState.inventory.map((i) => ({ ...i }));
    const newMovements: StockMovement[] = [];

    for (const item of order.items) {
      const product = currentState.products.find((p) => p.id === item.productId);
      const recipe = currentState.recipes.find(
        (r) => r.id === product?.recipeId || r.productId === item.productId
      );
      if (!recipe) continue;

      const yieldDiv = recipe.yieldQty > 0 ? recipe.yieldQty : 1;
      for (const ing of recipe.ingredients) {
        const inv = updatedInventory.find((x) => x.id === ing.itemId);
        if (!inv) continue;
        const perOrderQty = (ing.quantity / yieldDiv) * item.quantity;
        const deductInInvUnit = convertQuantityToInventoryUnit(perOrderQty, ing.unit, inv.unit);
        inv.availableQty = Math.max(0, Number((inv.availableQty - deductInInvUnit).toFixed(3)));
        newMovements.push({
          id: generateId('mov'),
          itemId: inv.id,
          itemName: inv.name,
          type: 'sale_deduction',
          quantity: Number(deductInInvUnit.toFixed(3)),
          unit: inv.unit,
          date: new Date().toISOString(),
          reason: `Auto-deducted for ${order.orderNumber} (${item.quantity}x ${item.name})`,
          referenceId: order.orderNumber,
          performedBy: 'System',
        });
      }
    }

    return {
      inventory: updatedInventory,
      movements: [...newMovements, ...currentState.stockMovements],
      deductedAny: newMovements.length > 0,
    };
  };

  const setActiveOutlet = (outletId: string) => {
    setState((prev) => ({ ...prev, activeOutletId: outletId }));
    addToast('Switched active restaurant outlet', 'info');
  };

  const setActiveUser = (staffId: string) => {
    setState((prev) => ({ ...prev, activeUserId: staffId }));
    const member = state.staff.find((s) => s.id === staffId);
    if (member) addToast(`Switched profile to ${member.name} (${member.role})`, 'info');
  };

  const addToCart = (
    product: Product,
    customization?: { name: string; priceDelta: number },
    notes?: string
  ) => {
    if (!product.available) {
      addToast(`${product.name} is currently marked unavailable`, 'warning');
      return;
    }
    setDraftCart((prev) => {
      const custName = customization?.name || '';
      const existing = prev.items.find(
        (i) =>
          i.productId === product.id &&
          (i.customization || '') === custName &&
          (i.notes || '') === (notes || '')
      );
      if (existing) {
        return {
          ...prev,
          items: prev.items.map((i) =>
            i.cartItemId === existing.cartItemId ? { ...i, quantity: i.quantity + 1 } : i
          ),
        };
      }
      const nextItem: CartItem = {
        cartItemId: generateId('ci'),
        productId: product.id,
        name: product.name,
        price: product.price,
        gstRate: product.gstRate,
        foodType: product.foodType,
        quantity: 1,
        customization: customization?.name,
        customizationPrice: customization?.priceDelta || 0,
        notes,
        discountType: 'percent',
        discountValue: 0,
      };
      return { ...prev, items: [...prev.items, nextItem] };
    });
  };

  const updateCartQty = (cartItemId: string, delta: number) => {
    setDraftCart((prev) => ({
      ...prev,
      items: prev.items
        .map((i) => (i.cartItemId === cartItemId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0),
    }));
  };

  const updateCartItemDiscount = (
    cartItemId: string,
    discountType: 'percent' | 'flat',
    discountValue: number
  ) => {
    setDraftCart((prev) => ({
      ...prev,
      items: prev.items.map((i) =>
        i.cartItemId === cartItemId
          ? { ...i, discountType, discountValue: Math.max(0, discountValue) }
          : i
      ),
    }));
  };

  const updateCartItemNotes = (cartItemId: string, notes: string) => {
    setDraftCart((prev) => ({
      ...prev,
      items: prev.items.map((i) => (i.cartItemId === cartItemId ? { ...i, notes } : i)),
    }));
  };

  const removeCartItem = (cartItemId: string) => {
    setDraftCart((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.cartItemId !== cartItemId),
    }));
  };

  const clearCart = () => setDraftCart(EMPTY_DRAFT);

  const loadTableIntoCart = (tableId: string) => {
    const tbl = state.tables.find((t) => t.id === tableId);
    if (!tbl) return;
    if (tbl.currentOrderId) {
      const existingOrder = state.orders.find((o) => o.id === tbl.currentOrderId);
      if (existingOrder && existingOrder.paymentStatus !== 'Paid') {
        setDraftCart({
          editingOrderId: existingOrder.id,
          orderType: existingOrder.orderType,
          tableId: tbl.id,
          customerId: existingOrder.customerId,
          items: existingOrder.items,
          orderDiscountType: existingOrder.orderDiscountType,
          orderDiscountValue: existingOrder.orderDiscountValue,
        });
        addToast(`Loaded ${existingOrder.orderNumber} from Table ${tbl.number}`, 'info');
        return;
      }
    }
    setDraftCart({
      ...EMPTY_DRAFT,
      orderType: 'Dine-In',
      tableId: tbl.id,
    });
  };

  const repeatCustomerOrder = (customerId: string): boolean => {
    const customer = state.customers.find((c) => c.id === customerId);
    const lastOrder = state.orders.find(
      (o) => o.customerId === customerId && o.orderStatus !== 'Cancelled'
    );
    if (!customer) return false;
    if (!lastOrder) {
      setDraftCart({
        ...EMPTY_DRAFT,
        orderType: 'Takeaway',
        customerId: customer.id,
      });
      addToast(`Selected ${customer.name} for a new order`, 'info');
      return true;
    }
    setDraftCart({
      orderType: lastOrder.orderType,
      customerId: customer.id,
      items: lastOrder.items.map((i) => ({ ...i, cartItemId: generateId('ci') })),
      orderDiscountType: 'percent',
      orderDiscountValue: 0,
    });
    addToast(`Loaded items from ${customer.name}'s last order (${lastOrder.orderNumber})`, 'success');
    return true;
  };

  const buildOrderFromDraft = (
    prevState: PosAppState,
    status: OrderStatus,
    kotSent: boolean
  ): Order => {
    const totals = calculateCartTotals(
      draftCart.items,
      draftCart.orderDiscountType,
      draftCart.orderDiscountValue
    );
    const table = prevState.tables.find((t) => t.id === draftCart.tableId);
    const customer = prevState.customers.find((c) => c.id === draftCart.customerId);
    const existing = draftCart.editingOrderId
      ? prevState.orders.find((o) => o.id === draftCart.editingOrderId)
      : undefined;

    const nextNumber =
      1046 + prevState.orders.filter((o) => !o.id.startsWith('ord-10')).length;

    return {
      id: existing ? existing.id : generateId('ord'),
      orderNumber: existing ? existing.orderNumber : `ORD-${nextNumber}`,
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
      outletId: prevState.activeOutletId,
      orderType: draftCart.orderType,
      tableId: draftCart.orderType === 'Dine-In' ? table?.id : undefined,
      tableNumber: draftCart.orderType === 'Dine-In' ? table?.number : undefined,
      customerId: customer?.id,
      customerName: customer?.name || 'Walk-in Guest',
      items: draftCart.items,
      orderDiscountType: draftCart.orderDiscountType,
      orderDiscountValue: draftCart.orderDiscountValue,
      ...totals,
      paymentStatus: existing?.paymentStatus || 'Unpaid',
      orderStatus: status,
      kotSent: existing?.kotSent || kotSent,
      inventoryDeducted: existing?.inventoryDeducted || false,
    };
  };

  const holdCurrentCart = (label?: string) => {
    if (draftCart.items.length === 0) return;
    const customer = state.customers.find((c) => c.id === draftCart.customerId);
    const table = state.tables.find((t) => t.id === draftCart.tableId);
    const holdLabel =
      label ||
      `${draftCart.orderType}${table ? ` ${table.number}` : ''} — ${
        customer?.name || 'Walk-in'
      }`;
    setState((prev) => ({
      ...prev,
      holdOrders: [
        {
          id: generateId('hold'),
          label: holdLabel,
          savedAt: new Date().toISOString(),
          orderType: draftCart.orderType,
          tableId: draftCart.tableId,
          customerId: draftCart.customerId,
          items: draftCart.items,
          orderDiscountType: draftCart.orderDiscountType,
          orderDiscountValue: draftCart.orderDiscountValue,
        },
        ...prev.holdOrders,
      ],
      activities: appendActivity(prev, `Order placed on hold: ${holdLabel}`, 'POS / Billing'),
    }));
    clearCart();
    addToast(`Order placed on hold (${holdLabel})`, 'info');
  };

  const resumeHoldOrder = (holdId: string) => {
    const held = state.holdOrders.find((h) => h.id === holdId);
    if (!held) return;
    setDraftCart({
      orderType: held.orderType,
      tableId: held.tableId,
      customerId: held.customerId,
      items: held.items,
      orderDiscountType: held.orderDiscountType,
      orderDiscountValue: held.orderDiscountValue,
    });
    setState((prev) => ({
      ...prev,
      holdOrders: prev.holdOrders.filter((h) => h.id !== holdId),
    }));
    addToast(`Resumed held order: ${held.label}`, 'success');
  };

  const deleteHoldOrder = (holdId: string) => {
    setState((prev) => ({
      ...prev,
      holdOrders: prev.holdOrders.filter((h) => h.id !== holdId),
    }));
  };

  const sendKotFromCart = (): Order | null => {
    if (draftCart.items.length === 0) {
      addToast('Add items to cart before sending KOT', 'warning');
      return null;
    }
    if (draftCart.orderType === 'Dine-In' && !draftCart.tableId) {
      addToast('Please select a table for Dine-In order', 'warning');
      return null;
    }

    let createdOrder: Order | null = null;
    setState((prev) => {
      const order = buildOrderFromDraft(prev, 'New', true);
      let inventory = prev.inventory;
      let stockMovements = prev.stockMovements;
      if (prev.settings.inventoryDeductionPolicy === 'on_kot' && !order.inventoryDeducted) {
        const res = applyRecipeDeduction(order, prev);
        inventory = res.inventory;
        stockMovements = res.movements;
        order.inventoryDeducted = res.deductedAny;
      }
      createdOrder = order;

      const kotNumber = `KOT-${402 + prev.kots.length}`;
      const newKot: KOTTicket = {
        id: generateId('kot'),
        kotNumber,
        orderId: order.id,
        orderNumber: order.orderNumber,
        orderType: order.orderType,
        tableNumber: order.tableNumber,
        createdAt: new Date().toISOString(),
        status: 'New',
        items: order.items.map((i) => ({
          name: i.name,
          quantity: i.quantity,
          customization: i.customization,
          notes: i.notes,
          foodType: i.foodType,
        })),
      };

      const exists = prev.orders.some((o) => o.id === order.id);
      const nextOrders = exists
        ? prev.orders.map((o) => (o.id === order.id ? order : o))
        : [order, ...prev.orders];

      const nextTables = prev.tables.map((t) =>
        t.id === order.tableId
          ? {
              ...t,
              status: 'occupied' as TableStatus,
              currentOrderId: order.id,
              occupiedSince: t.occupiedSince || new Date().toISOString(),
            }
          : t
      );

      return {
        ...prev,
        orders: nextOrders,
        kots: [newKot, ...prev.kots],
        tables: nextTables,
        inventory,
        stockMovements,
        activities: appendActivity(
          prev,
          `${kotNumber} sent to Kitchen for ${order.orderNumber}`,
          'Kitchen Display'
        ),
      };
    });

    clearCart();
    addToast('KOT sent to Kitchen Display System!', 'success');
    return createdOrder;
  };

  const saveOrderFromCart = (): Order | null => {
    if (draftCart.items.length === 0) {
      addToast('Add items to cart before saving', 'warning');
      return null;
    }
    let savedOrder: Order | null = null;
    setState((prev) => {
      const order = buildOrderFromDraft(prev, 'New', false);
      savedOrder = order;
      const exists = prev.orders.some((o) => o.id === order.id);
      const nextOrders = exists
        ? prev.orders.map((o) => (o.id === order.id ? order : o))
        : [order, ...prev.orders];
      const nextTables = prev.tables.map((t) =>
        t.id === order.tableId
          ? {
              ...t,
              status: 'occupied' as TableStatus,
              currentOrderId: order.id,
              occupiedSince: t.occupiedSince || new Date().toISOString(),
            }
          : t
      );
      return {
        ...prev,
        orders: nextOrders,
        tables: nextTables,
        activities: appendActivity(prev, `Order ${order.orderNumber} saved`, 'Orders'),
      };
    });
    clearCart();
    addToast('Order saved successfully', 'success');
    return savedOrder;
  };

  const processOrderPayment = (
    orderOrDraft: Order | 'draft',
    method: PaymentMethod,
    splitBreakdown?: { cash: number; upi: number; card: number }
  ): Order | null => {
    if (orderOrDraft === 'draft' && draftCart.items.length === 0) {
      addToast('Cart is empty', 'warning');
      return null;
    }

    let settledOrder: Order | null = null;
    setState((prev) => {
      const baseOrder =
        orderOrDraft === 'draft'
          ? buildOrderFromDraft(prev, 'Completed', true)
          : { ...orderOrDraft };

      const paidOrder: Order = {
        ...baseOrder,
        paymentMethod: method,
        splitBreakdown,
        paymentStatus: 'Paid',
        orderStatus: 'Completed',
      };

      let inventory = prev.inventory;
      let stockMovements = prev.stockMovements;
      if (prev.settings.inventoryDeductionPolicy !== 'manual' && !paidOrder.inventoryDeducted) {
        const res = applyRecipeDeduction(paidOrder, prev);
        inventory = res.inventory;
        stockMovements = res.movements;
        paidOrder.inventoryDeducted = res.deductedAny;
      }

      settledOrder = paidOrder;
      const exists = prev.orders.some((o) => o.id === paidOrder.id);
      const nextOrders = exists
        ? prev.orders.map((o) => (o.id === paidOrder.id ? paidOrder : o))
        : [paidOrder, ...prev.orders];

      // Free the table upon payment
      const nextTables = prev.tables.map((t) =>
        t.id === paidOrder.tableId || t.currentOrderId === paidOrder.id
          ? {
              ...t,
              status: 'available' as TableStatus,
              currentOrderId: undefined,
              occupiedSince: undefined,
            }
          : t
      );

      // Update customer loyalty & spending
      const earnedPoints = Math.floor(paidOrder.grandTotal / 50);
      const nextCustomers = prev.customers.map((c) =>
        c.id === paidOrder.customerId
          ? {
              ...c,
              totalOrders: c.totalOrders + 1,
              totalSpent: Number((c.totalSpent + paidOrder.grandTotal).toFixed(2)),
              lastPurchase: new Date().toISOString(),
              loyaltyPoints: c.loyaltyPoints + earnedPoints,
            }
          : c
      );

      return {
        ...prev,
        orders: nextOrders,
        tables: nextTables,
        customers: nextCustomers,
        inventory,
        stockMovements,
        activities: appendActivity(
          prev,
          `Payment ₹${paidOrder.grandTotal.toFixed(2)} (${method}) settled for ${paidOrder.orderNumber}`,
          'POS / Billing'
        ),
      };
    });

    if (orderOrDraft === 'draft') {
      clearCart();
    }
    addToast('Payment completed & Invoice generated!', 'success');
    return settledOrder;
  };

  const updateOrderStatus = (orderId: string, status: OrderStatus, cancelReason?: string) => {
    setState((prev) => {
      const target = prev.orders.find((o) => o.id === orderId);
      const nextOrders = prev.orders.map((o) =>
        o.id === orderId
          ? { ...o, orderStatus: status, cancelReason: cancelReason || o.cancelReason }
          : o
      );

      const nextTables = prev.tables.map((t) => {
        if (t.currentOrderId !== orderId) return t;
        if (status === 'Cancelled' || status === 'Completed') {
          return {
            ...t,
            status: 'available' as TableStatus,
            currentOrderId: undefined,
            occupiedSince: undefined,
          };
        }
        if (status === 'Ready') {
          return { ...t, status: 'billing_pending' as TableStatus };
        }
        return t;
      });

      return {
        ...prev,
        orders: nextOrders,
        tables: nextTables,
        activities: appendActivity(
          prev,
          `Order ${target?.orderNumber || orderId} marked ${status}`,
          'Orders'
        ),
      };
    });
    addToast(`Order status updated to ${status}`, 'success');
  };

  const updateKotStatus = (kotId: string, status: KOTStatus) => {
    setState((prev) => {
      const targetKot = prev.kots.find((k) => k.id === kotId);
      const nextKots = prev.kots.map((k) => (k.id === kotId ? { ...k, status } : k));

      let mappedOrderStatus: OrderStatus | null = null;
      if (status === 'Accepted' || status === 'Preparing') mappedOrderStatus = 'Preparing';
      if (status === 'Ready' || status === 'Served') mappedOrderStatus = 'Ready';

      const nextOrders =
        targetKot && mappedOrderStatus
          ? prev.orders.map((o) =>
              o.id === targetKot.orderId && o.orderStatus !== 'Completed'
                ? { ...o, orderStatus: mappedOrderStatus! }
                : o
            )
          : prev.orders;

      const nextTables =
        targetKot && status === 'Ready'
          ? prev.tables.map((t) =>
              t.currentOrderId === targetKot.orderId
                ? { ...t, status: 'billing_pending' as TableStatus }
                : t
            )
          : prev.tables;

      return {
        ...prev,
        kots: nextKots,
        orders: nextOrders,
        tables: nextTables,
        activities: appendActivity(
          prev,
          `${targetKot?.kotNumber || kotId} updated to ${status}`,
          'Kitchen Display'
        ),
      };
    });
    addToast(`KOT marked ${status}`, 'success');
  };

  const updateTableStatus = (tableId: string, status: TableStatus, reservedFor?: string) => {
    setState((prev) => ({
      ...prev,
      tables: prev.tables.map((t) =>
        t.id === tableId
          ? {
              ...t,
              status,
              reservedFor: status === 'reserved' ? reservedFor : undefined,
              currentOrderId: status === 'available' ? undefined : t.currentOrderId,
              occupiedSince:
                status === 'occupied'
                  ? t.occupiedSince || new Date().toISOString()
                  : status === 'available'
                  ? undefined
                  : t.occupiedSince,
            }
          : t
      ),
    }));
    addToast(`Table status updated`, 'success');
  };

  const saveProduct = (product: Omit<Product, 'id'> & { id?: string }): Product => {
    const saved: Product = { ...product, id: product.id || generateId('prod') };
    setState((prev) => {
      const exists = prev.products.some((p) => p.id === saved.id);
      return {
        ...prev,
        products: exists
          ? prev.products.map((p) => (p.id === saved.id ? saved : p))
          : [saved, ...prev.products],
        activities: appendActivity(
          prev,
          `${exists ? 'Updated' : 'Created'} product: ${saved.name}`,
          'Catalogue'
        ),
      };
    });
    addToast(`Product "${saved.name}" saved`, 'success');
    return saved;
  };

  const deleteProduct = (productId: string) => {
    const target = state.products.find((p) => p.id === productId);
    setState((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== productId),
      activities: appendActivity(
        prev,
        `Deleted product: ${target?.name || productId}`,
        'Catalogue'
      ),
    }));
    addToast('Product deleted from catalogue', 'info');
  };

  const saveRecipe = (recipe: Omit<Recipe, 'id'> & { id?: string }): Recipe => {
    const saved: Recipe = { ...recipe, id: recipe.id || generateId('rec') };
    setState((prev) => {
      const exists = prev.recipes.some((r) => r.id === saved.id);
      const nextRecipes = exists
        ? prev.recipes.map((r) => (r.id === saved.id ? saved : r))
        : [saved, ...prev.recipes];
      // Also auto-link recipeId on the linked product
      const nextProducts = prev.products.map((p) =>
        p.id === saved.productId ? { ...p, recipeId: saved.id } : p
      );
      return {
        ...prev,
        recipes: nextRecipes,
        products: nextProducts,
        activities: appendActivity(
          prev,
          `${exists ? 'Updated' : 'Created'} recipe: ${saved.name}`,
          'Recipes'
        ),
      };
    });
    addToast(`Recipe "${saved.name}" saved & mapped`, 'success');
    return saved;
  };

  const deleteRecipe = (recipeId: string) => {
    setState((prev) => ({
      ...prev,
      recipes: prev.recipes.filter((r) => r.id !== recipeId),
      products: prev.products.map((p) =>
        p.recipeId === recipeId ? { ...p, recipeId: undefined } : p
      ),
    }));
    addToast('Recipe deleted', 'info');
  };

  const saveInventoryItem = (item: Omit<InventoryItem, 'id'> & { id?: string }): InventoryItem => {
    const saved: InventoryItem = { ...item, id: item.id || generateId('inv') };
    setState((prev) => {
      const exists = prev.inventory.some((i) => i.id === saved.id);
      return {
        ...prev,
        inventory: exists
          ? prev.inventory.map((i) => (i.id === saved.id ? saved : i))
          : [saved, ...prev.inventory],
        activities: appendActivity(
          prev,
          `${exists ? 'Updated' : 'Added'} inventory item: ${saved.name}`,
          'Inventory'
        ),
      };
    });
    addToast(`Inventory item "${saved.name}" saved`, 'success');
    return saved;
  };

  const deleteInventoryItem = (itemId: string) => {
    setState((prev) => ({
      ...prev,
      inventory: prev.inventory.filter((i) => i.id !== itemId),
    }));
    addToast('Inventory item deleted', 'info');
  };

  const recordStockMovement = (
    itemId: string,
    type: StockMovementType,
    quantity: number,
    reason: string,
    referenceId?: string
  ) => {
    if (quantity <= 0) return;
    setState((prev) => {
      const item = prev.inventory.find((i) => i.id === itemId);
      if (!item) return prev;
      const isAddition = type === 'inward';
      const nextQty = isAddition
        ? Number((item.availableQty + quantity).toFixed(3))
        : Math.max(0, Number((item.availableQty - quantity).toFixed(3)));

      const mov: StockMovement = {
        id: generateId('mov'),
        itemId: item.id,
        itemName: item.name,
        type,
        quantity,
        unit: item.unit,
        date: new Date().toISOString(),
        reason,
        referenceId,
        performedBy: currentActorName,
      };
      return {
        ...prev,
        inventory: prev.inventory.map((i) =>
          i.id === itemId ? { ...i, availableQty: nextQty } : i
        ),
        stockMovements: [mov, ...prev.stockMovements],
        activities: appendActivity(
          prev,
          `Stock ${type}: ${quantity} ${item.unit} of ${item.name}`,
          'Inventory'
        ),
      };
    });
    addToast('Stock movement recorded', 'success');
  };

  const saveSupplier = (supplier: Omit<Supplier, 'id'> & { id?: string }): Supplier => {
    const saved: Supplier = { ...supplier, id: supplier.id || generateId('sup') };
    setState((prev) => {
      const exists = prev.suppliers.some((s) => s.id === saved.id);
      return {
        ...prev,
        suppliers: exists
          ? prev.suppliers.map((s) => (s.id === saved.id ? saved : s))
          : [saved, ...prev.suppliers],
      };
    });
    addToast(`Supplier "${saved.name}" saved`, 'success');
    return saved;
  };

  const deleteSupplier = (supplierId: string) => {
    setState((prev) => ({
      ...prev,
      suppliers: prev.suppliers.filter((s) => s.id !== supplierId),
    }));
    addToast('Supplier removed', 'info');
  };

  const recordSupplierPayment = (supplierId: string, amount: number) => {
    setState((prev) => ({
      ...prev,
      suppliers: prev.suppliers.map((s) =>
        s.id === supplierId
          ? { ...s, outstandingBalance: Math.max(0, Number((s.outstandingBalance - amount).toFixed(2))) }
          : s
      ),
      activities: appendActivity(
        prev,
        `Recorded supplier payment of ₹${amount.toFixed(2)}`,
        'Suppliers'
      ),
    }));
    addToast('Supplier payment recorded', 'success');
  };

  const createPurchaseOrder = (po: Omit<PurchaseOrder, 'id' | 'poNumber'>): PurchaseOrder => {
    const nextNum = 84 + state.purchaseOrders.length;
    const saved: PurchaseOrder = {
      ...po,
      id: generateId('po'),
      poNumber: `PO-2026-0${nextNum}`,
    };
    setState((prev) => ({
      ...prev,
      purchaseOrders: [saved, ...prev.purchaseOrders],
      activities: appendActivity(
        prev,
        `Created ${saved.poNumber} for ${saved.supplierName}`,
        'Purchasing'
      ),
    }));
    addToast(`Purchase Order ${saved.poNumber} created`, 'success');
    return saved;
  };

  const advancePurchaseOrderStatus = (poId: string, nextStatus: PurchaseOrderStatus) => {
    setState((prev) => {
      const po = prev.purchaseOrders.find((p) => p.id === poId);
      if (!po) return prev;

      let inventory = prev.inventory;
      let stockMovements = prev.stockMovements;
      let suppliers = prev.suppliers;
      const shouldReceiveStock =
        nextStatus === 'Received' && po.status !== 'Received' && po.status !== 'Completed';

      if (shouldReceiveStock) {
        const newMovements: StockMovement[] = [];
        inventory = prev.inventory.map((inv) => {
          const poItem = po.items.find((i) => i.itemId === inv.id);
          if (!poItem) return inv;
          const added = convertQuantityToInventoryUnit(poItem.quantity, poItem.unit, inv.unit);
          newMovements.push({
            id: generateId('mov'),
            itemId: inv.id,
            itemName: inv.name,
            type: 'inward',
            quantity: added,
            unit: inv.unit,
            date: new Date().toISOString(),
            reason: `${po.poNumber} Goods Received`,
            referenceId: po.poNumber,
            performedBy: currentActorName,
          });
          return {
            ...inv,
            availableQty: Number((inv.availableQty + added).toFixed(3)),
            purchasePrice: poItem.purchasePrice,
          };
        });
        stockMovements = [...newMovements, ...prev.stockMovements];
        suppliers = prev.suppliers.map((s) =>
          s.id === po.supplierId
            ? { ...s, outstandingBalance: Number((s.outstandingBalance + po.grandTotal).toFixed(2)) }
            : s
        );
      }

      return {
        ...prev,
        purchaseOrders: prev.purchaseOrders.map((p) =>
          p.id === poId
            ? {
                ...p,
                status: nextStatus,
                receivedAt: nextStatus === 'Received' ? new Date().toISOString() : p.receivedAt,
              }
            : p
        ),
        inventory,
        stockMovements,
        suppliers,
        activities: appendActivity(
          prev,
          `${po.poNumber} moved to ${nextStatus}${shouldReceiveStock ? ' (stock added)' : ''}`,
          'Purchasing'
        ),
      };
    });
    addToast(
      nextStatus === 'Received'
        ? 'Goods received & inventory stock updated!'
        : `PO status updated to ${nextStatus}`,
      'success'
    );
  };

  const saveCustomer = (customer: Omit<Customer, 'id'> & { id?: string }): Customer => {
    const saved: Customer = { ...customer, id: customer.id || generateId('cust') };
    setState((prev) => {
      const exists = prev.customers.some((c) => c.id === saved.id);
      return {
        ...prev,
        customers: exists
          ? prev.customers.map((c) => (c.id === saved.id ? saved : c))
          : [saved, ...prev.customers],
      };
    });
    addToast(`Customer "${saved.name}" saved`, 'success');
    return saved;
  };

  const deleteCustomer = (customerId: string) => {
    setState((prev) => ({
      ...prev,
      customers: prev.customers.filter((c) => c.id !== customerId),
    }));
    addToast('Customer deleted', 'info');
  };

  const saveExpense = (expense: Omit<Expense, 'id'> & { id?: string }): Expense => {
    const saved: Expense = { ...expense, id: expense.id || generateId('exp') };
    setState((prev) => {
      const exists = prev.expenses.some((e) => e.id === saved.id);
      return {
        ...prev,
        expenses: exists
          ? prev.expenses.map((e) => (e.id === saved.id ? saved : e))
          : [saved, ...prev.expenses],
        activities: appendActivity(
          prev,
          `Recorded expense: ${saved.description} (₹${saved.amount})`,
          'Expenses'
        ),
      };
    });
    addToast('Expense saved', 'success');
    return saved;
  };

  const deleteExpense = (expenseId: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== expenseId),
    }));
    addToast('Expense deleted', 'info');
  };

  const saveStaffMember = (member: Omit<StaffMember, 'id'> & { id?: string }): StaffMember => {
    const saved: StaffMember = { ...member, id: member.id || generateId('stf') };
    setState((prev) => {
      const exists = prev.staff.some((s) => s.id === saved.id);
      return {
        ...prev,
        staff: exists
          ? prev.staff.map((s) => (s.id === saved.id ? saved : s))
          : [saved, ...prev.staff],
      };
    });
    addToast(`Staff member "${saved.name}" saved`, 'success');
    return saved;
  };

  const deleteStaffMember = (staffId: string) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.filter((s) => s.id !== staffId),
    }));
    addToast('Staff member removed', 'info');
  };

  const toggleRolePermission = (role: RoleName, perm: PermissionKey) => {
    setState((prev) => ({
      ...prev,
      rolePermissions: {
        ...prev.rolePermissions,
        [role]: {
          ...prev.rolePermissions[role],
          [perm]: !prev.rolePermissions[role]?.[perm],
        },
      },
    }));
  };

  const updateSettings = (partial: Partial<SettingsState>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
    addToast('Settings saved', 'success');
  };

  const saveOutlet = (outlet: Omit<Outlet, 'id'> & { id?: string }) => {
    const saved: Outlet = { ...outlet, id: outlet.id || generateId('out') };
    setState((prev) => {
      const exists = prev.outlets.some((o) => o.id === saved.id);
      return {
        ...prev,
        outlets: exists
          ? prev.outlets.map((o) => (o.id === saved.id ? saved : o))
          : [...prev.outlets, saved],
      };
    });
    addToast(`Outlet "${saved.name}" saved`, 'success');
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_SEED_STATE);
    setDraftCart(EMPTY_DRAFT);
    addToast('Prototype data reset to defaults', 'info');
  };

  return (
    <PosContext.Provider
      value={{
        state,
        draftCart,
        setDraftCart,
        addToast,
        setActiveOutlet,
        setActiveUser,
        addToCart,
        updateCartQty,
        updateCartItemDiscount,
        updateCartItemNotes,
        removeCartItem,
        clearCart,
        loadTableIntoCart,
        repeatCustomerOrder,
        holdCurrentCart,
        resumeHoldOrder,
        deleteHoldOrder,
        sendKotFromCart,
        saveOrderFromCart,
        processOrderPayment,
        updateOrderStatus,
        updateKotStatus,
        updateTableStatus,
        saveProduct,
        deleteProduct,
        saveRecipe,
        deleteRecipe,
        saveInventoryItem,
        deleteInventoryItem,
        recordStockMovement,
        saveSupplier,
        deleteSupplier,
        recordSupplierPayment,
        createPurchaseOrder,
        advancePurchaseOrderStatus,
        saveCustomer,
        deleteCustomer,
        saveExpense,
        deleteExpense,
        saveStaffMember,
        deleteStaffMember,
        toggleRolePermission,
        updateSettings,
        saveOutlet,
        resetDemoData,
      }}
    >
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </PosContext.Provider>
  );
};

export function usePos(): PosContextValue {
  const ctx = useContext(PosContext);
  if (!ctx) throw new Error('usePos must be used within PosProvider');
  return ctx;
}
