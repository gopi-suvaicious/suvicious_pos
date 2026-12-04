export type FoodType = 'veg' | 'non-veg' | 'egg';

export type OrderType = 'Dine-In' | 'Takeaway' | 'Delivery';

export type OrderStatus = 'New' | 'Preparing' | 'Ready' | 'Completed' | 'Cancelled';

export type PaymentStatus = 'Unpaid' | 'Paid' | 'Partial';

export type PaymentMethod = 'Cash' | 'UPI' | 'Card' | 'Split';

export type KOTStatus = 'New' | 'Accepted' | 'Preparing' | 'Ready' | 'Served';

export type TableStatus = 'available' | 'occupied' | 'reserved' | 'billing_pending';

export type PurchaseOrderStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Approved'
  | 'Received'
  | 'Completed';

export type RoleName =
  | 'Super Admin'
  | 'Owner'
  | 'Manager'
  | 'Cashier'
  | 'Kitchen Staff'
  | 'Inventory Manager'
  | 'Accountant'
  | 'Waiter';

export interface Outlet {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
  gstin: string;
}

export interface ProductCustomizationOption {
  name: string;
  priceDelta: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  price: number;
  gstRate: number;
  foodType: FoodType;
  available: boolean;
  image: string;
  recipeId?: string;
  prepTimeMins: number;
  description: string;
  customizations?: ProductCustomizationOption[];
}

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  availableQty: number;
  unit: 'kg' | 'g' | 'L' | 'ml' | 'pcs' | 'pack';
  minStock: number;
  purchasePrice: number;
  expiryDate: string;
  batchNo: string;
}

export type StockMovementType =
  | 'inward'
  | 'outward'
  | 'adjustment'
  | 'transfer'
  | 'wastage'
  | 'sale_deduction';

export interface StockMovement {
  id: string;
  itemId: string;
  itemName: string;
  type: StockMovementType;
  quantity: number;
  unit: string;
  date: string;
  reason: string;
  referenceId?: string;
  performedBy: string;
}

export interface RecipeIngredient {
  itemId: string;
  quantity: number;
  unit: string;
}

export interface Recipe {
  id: string;
  name: string;
  productId: string;
  yieldQty: number;
  prepCost: number;
  instructions: string;
  ingredients: RecipeIngredient[];
}

export interface TableItem {
  id: string;
  number: string;
  zone: 'Main Dining' | 'Patio' | 'VIP Lounge';
  capacity: number;
  status: TableStatus;
  currentOrderId?: string;
  occupiedSince?: string;
  reservedFor?: string;
}

export interface CartItem {
  cartItemId: string;
  productId: string;
  name: string;
  price: number;
  gstRate: number;
  foodType: FoodType;
  quantity: number;
  customization?: string;
  customizationPrice?: number;
  notes?: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  outletId: string;
  orderType: OrderType;
  tableId?: string;
  tableNumber?: string;
  customerId?: string;
  customerName: string;
  items: CartItem[];
  orderDiscountType: 'percent' | 'flat';
  orderDiscountValue: number;
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  grandTotal: number;
  paymentMethod?: PaymentMethod;
  splitBreakdown?: {
    cash: number;
    upi: number;
    card: number;
  };
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  kotSent: boolean;
  inventoryDeducted: boolean;
  cancelReason?: string;
}

export interface HoldOrder {
  id: string;
  label: string;
  savedAt: string;
  orderType: OrderType;
  tableId?: string;
  customerId?: string;
  items: CartItem[];
  orderDiscountType: 'percent' | 'flat';
  orderDiscountValue: number;
}

export interface KOTTicket {
  id: string;
  kotNumber: string;
  orderId: string;
  orderNumber: string;
  orderType: OrderType;
  tableNumber?: string;
  createdAt: string;
  status: KOTStatus;
  items: {
    name: string;
    quantity: number;
    customization?: string;
    notes?: string;
    foodType: FoodType;
  }[];
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  gstin: string;
  address: string;
  outstandingBalance: number;
}

export interface PurchaseOrderItem {
  itemId: string;
  itemName: string;
  quantity: number;
  unit: string;
  purchasePrice: number;
  taxPercent: number;
  total: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  date: string;
  status: PurchaseOrderStatus;
  items: PurchaseOrderItem[];
  subtotal: number;
  taxTotal: number;
  grandTotal: number;
  notes?: string;
  receivedAt?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  totalOrders: number;
  totalSpent: number;
  lastPurchase: string;
  loyaltyPoints: number;
}

export interface Expense {
  id: string;
  category:
    | 'Ingredients'
    | 'Utilities'
    | 'Rent'
    | 'Staff Welfare'
    | 'Maintenance'
    | 'Marketing'
    | 'Packaging'
    | 'Other';
  description: string;
  amount: number;
  date: string;
  paymentMethod: 'Cash' | 'UPI' | 'Bank Transfer' | 'Card';
  notes?: string;
  receiptName?: string;
  receiptDataUrl?: string;
}

export interface StaffMember {
  id: string;
  name: string;
  role: RoleName;
  phone: string;
  email: string;
  pin: string;
  status: 'Active' | 'Inactive';
  joinedAt: string;
}

export type PermissionKey =
  | 'pos_billing'
  | 'apply_discounts'
  | 'cancel_orders'
  | 'manage_catalogue'
  | 'manage_recipes_costing'
  | 'manage_inventory'
  | 'approve_purchases'
  | 'manage_kitchen'
  | 'view_reports'
  | 'manage_expenses'
  | 'manage_staff'
  | 'manage_settings';

export type RolePermissionMatrix = Record<RoleName, Record<PermissionKey, boolean>>;

export interface ActivityLog {
  id: string;
  timestamp: string;
  message: string;
  module: string;
  actor: string;
}

export interface SettingsState {
  restaurantName: string;
  tagline: string;
  currencySymbol: string;
  fssaiLicense: string;
  gstNumber: string;
  defaultGstRate: number;
  gstInclusive: boolean;
  serviceChargePercent: number;
  invoicePrefix: string;
  invoiceFooter: string;
  showQrOnInvoice: boolean;
  acceptCash: boolean;
  acceptUpi: boolean;
  acceptCard: boolean;
  acceptSplit: boolean;
  upiId: string;
  thermalPrinterWidth: '58mm' | '80mm';
  autoPrintKot: boolean;
  autoPrintBill: boolean;
  kotAlertSound: boolean;
  prepWarningMinutes: number;
  inventoryDeductionPolicy: 'on_payment' | 'on_kot' | 'manual';
  lowStockNotify: boolean;
  dailySummaryEmail: boolean;
  darkSidebar: boolean;
}

export interface PosAppState {
  outlets: Outlet[];
  activeOutletId: string;
  products: Product[];
  inventory: InventoryItem[];
  stockMovements: StockMovement[];
  recipes: Recipe[];
  tables: TableItem[];
  orders: Order[];
  holdOrders: HoldOrder[];
  kots: KOTTicket[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  customers: Customer[];
  expenses: Expense[];
  staff: StaffMember[];
  rolePermissions: RolePermissionMatrix;
  activeUserId: string;
  settings: SettingsState;
  activities: ActivityLog[];
}
