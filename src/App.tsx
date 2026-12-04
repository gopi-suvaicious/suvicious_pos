import React from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PosProvider } from './context/PosContext';
import { Layout } from './components/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { PosBillingPage } from './pages/PosBillingPage';
import { OrdersPage } from './pages/OrdersPage';
import { TablesPage } from './pages/TablesPage';
import { CataloguePage } from './pages/CataloguePage';
import { RecipesPage } from './pages/RecipesPage';
import { CostingPage } from './pages/CostingPage';
import { InventoryPage } from './pages/InventoryPage';
import { PurchasingPage } from './pages/PurchasingPage';
import { SuppliersPage } from './pages/SuppliersPage';
import { KitchenDisplayPage } from './pages/KitchenDisplayPage';
import { CustomersPage } from './pages/CustomersPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { ReportsPage } from './pages/ReportsPage';
import { StaffRolesPage } from './pages/StaffRolesPage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  return (
    <PosProvider>
      <HashRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/pos" element={<PosBillingPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/tables" element={<TablesPage />} />
            <Route path="/catalogue" element={<CataloguePage />} />
            <Route path="/recipes" element={<RecipesPage />} />
            <Route path="/costing" element={<CostingPage />} />
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/purchasing" element={<PurchasingPage />} />
            <Route path="/suppliers" element={<SuppliersPage />} />
            <Route path="/kitchen" element={<KitchenDisplayPage />} />
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/expenses" element={<ExpensesPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/staff" element={<StaffRolesPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </HashRouter>
    </PosProvider>
  );
}

export default App;
