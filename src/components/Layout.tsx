import React, { useEffect, useMemo, useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  ClipboardList,
  Grid2x2,
  BookOpen,
  ChefHat,
  Calculator,
  Boxes,
  ShoppingCart,
  Truck,
  Flame,
  Users,
  Receipt,
  BarChart3,
  UserCog,
  Settings,
  Search,
  Bell,
  Plus,
  ChevronDown,
  Menu,
  X,
  AlertTriangle,
  Clock,
  MapPin,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { usePos } from '../context/PosContext';
import { formatCompactCurrency } from '../utils/format';

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/pos', label: 'POS / Billing', icon: ShoppingBag },
  { to: '/orders', label: 'Orders', icon: ClipboardList },
  { to: '/tables', label: 'Tables', icon: Grid2x2 },
  { to: '/catalogue', label: 'Catalogue', icon: BookOpen },
  { to: '/recipes', label: 'Recipes', icon: ChefHat },
  { to: '/costing', label: 'Costing', icon: Calculator },
  { to: '/inventory', label: 'Inventory', icon: Boxes },
  { to: '/purchasing', label: 'Purchasing', icon: ShoppingCart },
  { to: '/suppliers', label: 'Suppliers', icon: Truck },
  { to: '/kitchen', label: 'Kitchen Display', icon: Flame },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/expenses', label: 'Expenses', icon: Receipt },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/staff', label: 'Staff & Roles', icon: UserCog },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state, setActiveOutlet, setActiveUser } = usePos();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
    setNotifOpen(false);
    setQuickOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  const activeOutlet =
    state.outlets.find((o) => o.id === state.activeOutletId) || state.outlets[0];
  const activeUser =
    state.staff.find((s) => s.id === state.activeUserId) || state.staff[0];

  const lowStockItems = useMemo(
    () => state.inventory.filter((i) => i.availableQty <= i.minStock),
    [state.inventory]
  );
  const activeKots = useMemo(
    () => state.kots.filter((k) => k.status !== 'Served'),
    [state.kots]
  );
  const notifCount = lowStockItems.length + activeKots.filter((k) => k.status === 'New').length;

  const globalResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { products: [], orders: [], customers: [], inventory: [] };
    return {
      products: state.products
        .filter((p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q))
        .slice(0, 4),
      orders: state.orders
        .filter(
          (o) =>
            o.orderNumber.toLowerCase().includes(q) ||
            o.customerName.toLowerCase().includes(q)
        )
        .slice(0, 4),
      customers: state.customers
        .filter((c) => c.name.toLowerCase().includes(q) || c.phone.includes(q))
        .slice(0, 3),
      inventory: state.inventory
        .filter((i) => i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q))
        .slice(0, 3),
    };
  }, [searchQuery, state.products, state.orders, state.customers, state.inventory]);

  const hasSearchResults =
    globalResults.products.length +
      globalResults.orders.length +
      globalResults.customers.length +
      globalResults.inventory.length >
    0;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#111827] text-slate-300 select-none">
      <div className="px-4 py-4 border-b border-slate-800/80 flex items-center justify-between">
        <BrandMark variant="dark" size="md" subtitle="Restaurant OS" />
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const badgeCount =
            item.to === '/kitchen'
              ? activeKots.length
              : item.to === '/inventory'
              ? lowStockItems.length
              : 0;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2 rounded-xl text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'bg-[#D6883B] text-[#26190B] font-semibold shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#26190B]' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {badgeCount > 0 && (
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full ${
                        isActive
                          ? 'bg-[#26190B]/15 text-[#26190B]'
                          : item.to === '/inventory'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-slate-700 text-slate-200'
                      }`}
                    >
                      {badgeCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-800/80">
        <div className="rounded-xl bg-slate-800/60 px-3 py-2.5 text-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span>Active Outlet</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
          </div>
          <div className="font-medium text-white truncate mt-0.5">{activeOutlet?.city}</div>
          <div className="text-[11px] text-slate-400 truncate">{activeOutlet?.name}</div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8F7F4] text-slate-900">
      {/* Desktop persistent dark navy sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen border-r border-slate-800 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] h-full z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 lg:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="hidden sm:flex items-center gap-2.5 min-w-0">
              <div className="flex items-center gap-1.5 bg-[#FDF6EE] border border-[#EED6BC] rounded-xl px-3 py-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#9E5316] shrink-0" />
                <select
                  value={state.activeOutletId}
                  onChange={(e) => setActiveOutlet(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-[#26190B] focus:outline-none cursor-pointer max-w-[200px] truncate"
                >
                  {state.outlets.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Global Search */}
          <div className="relative flex-1 max-w-md">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search menu items, orders, customers, stock..."
                className="w-full pl-9 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D6883B]/40 focus:border-[#9E5316] focus:bg-white transition"
              />
            </div>

            {searchOpen && searchQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-200 p-3 z-50 max-h-96 overflow-y-auto">
                {!hasSearchResults ? (
                  <div className="text-xs text-slate-500 text-center py-6">
                    No matching records for "{searchQuery}"
                  </div>
                ) : (
                  <div className="space-y-3 text-xs">
                    {globalResults.products.length > 0 && (
                      <div>
                        <div className="text-[10px] font-semibold uppercase text-slate-400 px-2 mb-1">
                          Catalogue
                        </div>
                        {globalResults.products.map((p) => (
                          <button
                            key={p.id}
                            onClick={() => {
                              navigate('/catalogue');
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-left"
                          >
                            <span className="font-medium text-slate-800">{p.name}</span>
                            <span className="text-slate-500">
                              {formatCompactCurrency(p.price, state.settings.currencySymbol)}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    {globalResults.orders.length > 0 && (
                      <div>
                        <div className="text-[10px] font-semibold uppercase text-slate-400 px-2 mb-1">
                          Orders
                        </div>
                        {globalResults.orders.map((o) => (
                          <button
                            key={o.id}
                            onClick={() => {
                              navigate('/orders');
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-left"
                          >
                            <span className="font-medium text-slate-800">
                              {o.orderNumber} • {o.customerName}
                            </span>
                            <span className="text-slate-500">{o.orderStatus}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {globalResults.customers.length > 0 && (
                      <div>
                        <div className="text-[10px] font-semibold uppercase text-slate-400 px-2 mb-1">
                          Customers
                        </div>
                        {globalResults.customers.map((c) => (
                          <button
                            key={c.id}
                            onClick={() => {
                              navigate('/customers');
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-left"
                          >
                            <span className="font-medium text-slate-800">{c.name}</span>
                            <span className="text-slate-500">{c.phone}</span>
                          </button>
                        ))}
                      </div>
                    )}
                    {globalResults.inventory.length > 0 && (
                      <div>
                        <div className="text-[10px] font-semibold uppercase text-slate-400 px-2 mb-1">
                          Inventory
                        </div>
                        {globalResults.inventory.map((i) => (
                          <button
                            key={i.id}
                            onClick={() => {
                              navigate('/inventory');
                              setSearchOpen(false);
                              setSearchQuery('');
                            }}
                            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-50 text-left"
                          >
                            <span className="font-medium text-slate-800">{i.name}</span>
                            <span className="text-slate-500">
                              {i.availableQty} {i.unit}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Top Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Live Date & Time */}
            <div className="hidden xl:flex items-center gap-2 text-xs text-slate-500 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-medium text-slate-700">
                {now.toLocaleDateString('en-IN', {
                  weekday: 'short',
                  day: '2-digit',
                  month: 'short',
                })}
              </span>
              <span className="text-slate-300">|</span>
              <span className="font-mono text-slate-700">
                {now.toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </span>
            </div>

            {/* Quick Action Button */}
            <div className="relative">
              <button
                onClick={() => {
                  setQuickOpen((v) => !v);
                  setNotifOpen(false);
                  setProfileOpen(false);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#9E5316] hover:bg-[#864511] text-white text-xs font-semibold shadow-sm transition"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Quick Action</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-80" />
              </button>
              {quickOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-xs">
                  <button
                    onClick={() => navigate('/pos')}
                    className="w-full text-left px-4 py-2 hover:bg-slate-50 font-medium text-slate-700"
                  >
                    + New POS Order
                  </button>
                  <button
                    onClick={() => navigate('/catalogue')}
                    className="w-full text-left px-4 py-2 hover:bg-slate-50 font-medium text-slate-700"
                  >
                    + Add Catalogue Item
                  </button>
                  <button
                    onClick={() => navigate('/purchasing')}
                    className="w-full text-left px-4 py-2 hover:bg-slate-50 font-medium text-slate-700"
                  >
                    + Create Purchase Order
                  </button>
                  <button
                    onClick={() => navigate('/expenses')}
                    className="w-full text-left px-4 py-2 hover:bg-slate-50 font-medium text-slate-700"
                  >
                    + Record Expense
                  </button>
                  <button
                    onClick={() => navigate('/kitchen')}
                    className="w-full text-left px-4 py-2 hover:bg-slate-50 font-medium text-slate-700"
                  >
                    Open Kitchen Display
                  </button>
                </div>
              )}
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setQuickOpen(false);
                  setProfileOpen(false);
                }}
                className="relative p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {notifCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#9E5316] text-white text-[10px] font-bold flex items-center justify-center">
                    {notifCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 p-3 z-50">
                  <div className="flex items-center justify-between px-1 pb-2 border-b border-slate-100">
                    <span className="text-xs font-semibold text-slate-900">Alerts & Kitchen</span>
                    <span className="text-[11px] text-slate-400">{notifCount} active</span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 mt-1">
                    {lowStockItems.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => navigate('/inventory')}
                        className="w-full text-left py-2.5 px-1.5 hover:bg-slate-50 rounded-lg flex items-start gap-2.5"
                      >
                        <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <div className="font-medium text-slate-800">Low Stock: {item.name}</div>
                          <div className="text-slate-500">
                            {item.availableQty} {item.unit} left (min {item.minStock} {item.unit})
                          </div>
                        </div>
                      </button>
                    ))}
                    {activeKots
                      .filter((k) => k.status === 'New')
                      .map((kot) => (
                        <button
                          key={kot.id}
                          onClick={() => navigate('/kitchen')}
                          className="w-full text-left py-2.5 px-1.5 hover:bg-slate-50 rounded-lg flex items-start gap-2.5"
                        >
                          <Flame className="w-4 h-4 text-[#9E5316] shrink-0 mt-0.5" />
                          <div className="text-xs">
                            <div className="font-medium text-slate-800">
                              Pending {kot.kotNumber} ({kot.orderNumber})
                            </div>
                            <div className="text-slate-500">
                              {kot.items.length} items waiting in Kitchen
                            </div>
                          </div>
                        </button>
                      ))}
                    {notifCount === 0 && (
                      <div className="text-xs text-slate-400 text-center py-6">
                        All systems nominal. No pending alerts.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Switcher */}
            <div className="relative">
              <button
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                  setQuickOpen(false);
                }}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-50"
              >
                <div className="w-7 h-7 rounded-lg bg-[#26190B] text-[#D6883B] font-bold text-xs flex items-center justify-center">
                  {activeUser?.name
                    .split(' ')
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join('')}
                </div>
                <div className="hidden md:block text-left">
                  <div className="text-xs font-semibold text-slate-800 leading-none">
                    {activeUser?.name}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{activeUser?.role}</div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden md:block" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl shadow-xl border border-slate-200 p-2 z-50">
                  <div className="text-[10px] font-semibold uppercase text-slate-400 px-2 py-1">
                    Switch Active Staff Profile
                  </div>
                  {state.staff.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        setActiveUser(s.id);
                        setProfileOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs ${
                        s.id === activeUser?.id
                          ? 'bg-[#FDF6EE] text-[#9E5316] font-semibold'
                          : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <span>{s.name}</span>
                      <span className="text-[10px] text-slate-400">{s.role}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
