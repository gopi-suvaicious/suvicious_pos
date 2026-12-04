import React, { useMemo } from 'react';
import { Calculator, TrendingUp, Percent, IndianRupee } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { usePos } from '../context/PosContext';
import { Badge, PageHeader } from '../components/ui';
import { calculateRecipeCost, formatCurrency } from '../utils/format';

export const CostingPage: React.FC = () => {
  const { state } = usePos();
  const sym = state.settings.currencySymbol;

  const costingRows = useMemo(() => {
    return state.products.map((product) => {
      const recipe = state.recipes.find(
        (r) => r.id === product.recipeId || r.productId === product.id
      );
      const { ingredientCost, prepCost, totalCost } = calculateRecipeCost(recipe, state.inventory);
      const grossProfit = product.price - totalCost;
      const marginPercent = product.price > 0 ? (grossProfit / product.price) * 100 : 0;
      return {
        product,
        recipe,
        ingredientCost,
        prepCost,
        totalCost,
        grossProfit,
        marginPercent,
      };
    });
  }, [state.products, state.recipes, state.inventory]);

  const mappedRows = costingRows.filter((r) => Boolean(r.recipe));
  const avgMargin =
    mappedRows.length > 0
      ? mappedRows.reduce((a, b) => a + b.marginPercent, 0) / mappedRows.length
      : 0;
  const avgFoodCostPct = 100 - avgMargin;

  const chartData = mappedRows.slice(0, 8).map((r) => ({
    name: r.product.name.split(' ').slice(0, 2).join(' '),
    Cost: Number(r.totalCost.toFixed(1)),
    Profit: Number(r.grossProfit.toFixed(1)),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recipe Costing & Menu Profitability"
        description="Automated food costing calculated directly from recipe ingredient quantities and latest inventory purchase prices."
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Costed Menu Items</span>
            <Calculator className="w-4 h-4 text-[#9E5316]" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {mappedRows.length} / {state.products.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Mapped with active recipes</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Average Gross Margin</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-2">{avgMargin.toFixed(1)}%</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Target benchmark: 65%+</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Average Food Cost %</span>
            <Percent className="w-4 h-4 text-[#D6883B]" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2">
            {avgFoodCostPct.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Ingredient + Prep overhead</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Highest Margin Dish</span>
            <IndianRupee className="w-4 h-4 text-[#9E5316]" />
          </div>
          <div className="text-base font-bold text-slate-900 mt-2 truncate">
            {mappedRows.sort((a, b) => b.marginPercent - a.marginPercent)[0]?.product.name || '—'}
          </div>
          <div className="text-[11px] text-emerald-700 mt-0.5 font-semibold">
            {mappedRows[0]?.marginPercent.toFixed(1)}% margin
          </div>
        </div>
      </div>

      {/* Cost vs Profit Chart */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-900 mb-1">
          Making Cost vs. Gross Profit per Dish
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Visual comparison of recipe production cost and unit profit contribution
        </p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip formatter={(v: number) => formatCurrency(v, sym)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Cost" stackId="a" fill="#26190B" />
              <Bar dataKey="Profit" stackId="a" fill="#D6883B" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Costing Breakdown Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3 font-semibold">Product Name</th>
                <th className="px-4 py-3 font-semibold">Ingredient Cost</th>
                <th className="px-4 py-3 font-semibold">Prep Cost</th>
                <th className="px-4 py-3 font-semibold">Total Making Cost</th>
                <th className="px-4 py-3 font-semibold">Selling Price</th>
                <th className="px-4 py-3 font-semibold">Gross Profit</th>
                <th className="px-4 py-3 font-semibold">Profit Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {costingRows.map((row) => (
                <tr key={row.product.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{row.product.name}</div>
                    <div className="text-[11px] text-slate-400">
                      {row.recipe ? `Recipe: ${row.recipe.name}` : 'No recipe mapped'}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {row.recipe ? formatCurrency(row.ingredientCost, sym) : '—'}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {row.recipe ? formatCurrency(row.prepCost, sym) : '—'}
                  </td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {row.recipe ? formatCurrency(row.totalCost, sym) : '—'}
                  </td>
                  <td className="px-4 py-3 font-bold text-slate-900">
                    {formatCurrency(row.product.price, sym)}
                  </td>
                  <td className="px-4 py-3 font-bold text-emerald-700">
                    {row.recipe ? formatCurrency(row.grossProfit, sym) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    {row.recipe ? (
                      <Badge
                        variant={
                          row.marginPercent >= 65
                            ? 'success'
                            : row.marginPercent >= 45
                            ? 'caramel'
                            : 'danger'
                        }
                      >
                        {row.marginPercent.toFixed(1)}%
                      </Badge>
                    ) : (
                      <Badge variant="neutral">Unmapped</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
