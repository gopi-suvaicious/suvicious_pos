import React from 'react';
import { Printer, Download, CheckCircle2 } from 'lucide-react';
import { Modal } from './ui';
import { BrandMark } from './BrandMark';
import { Order, SettingsState, Outlet } from '../types/pos';
import { formatCurrency, formatDateTime } from '../utils/format';

interface InvoiceModalProps {
  open: boolean;
  onClose: () => void;
  order: Order | null;
  settings: SettingsState;
  outlet?: Outlet;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({
  open,
  onClose,
  order,
  settings,
  outlet,
}) => {
  if (!order) return null;

  const sym = settings.currencySymbol;

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    const lines = [
      `${settings.restaurantName}`,
      `${outlet?.name || ''}`,
      `${outlet?.address || ''}`,
      `GSTIN: ${settings.gstNumber} | FSSAI: ${settings.fssaiLicense}`,
      '----------------------------------------',
      `Invoice #: ${settings.invoicePrefix}-${order.orderNumber.replace('ORD-', '')}`,
      `Order #: ${order.orderNumber} (${order.orderType}${
        order.tableNumber ? ` • ${order.tableNumber}` : ''
      })`,
      `Date: ${formatDateTime(order.createdAt)}`,
      `Customer: ${order.customerName}`,
      '----------------------------------------',
      ...order.items.map((item) => {
        const unit = item.price + (item.customizationPrice || 0);
        return `${item.quantity}x ${item.name}${
          item.customization ? ` (${item.customization})` : ''
        } — ${formatCurrency(unit * item.quantity, sym)}`;
      }),
      '----------------------------------------',
      `Subtotal:      ${formatCurrency(order.subtotal, sym)}`,
      `Discount:     -${formatCurrency(order.discountTotal, sym)}`,
      `GST Tax:       ${formatCurrency(order.taxTotal, sym)}`,
      `GRAND TOTAL:   ${formatCurrency(order.grandTotal, sym)}`,
      `Payment:       ${order.paymentMethod || 'Pending'} (${order.paymentStatus})`,
      '----------------------------------------',
      settings.invoiceFooter,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${order.orderNumber}-invoice.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Tax Invoice Preview"
      subtitle={`Order ${order.orderNumber} • ${order.paymentStatus}`}
      size="sm"
      footer={
        <>
          <button
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            <Download className="w-4 h-4" />
            Download Receipt
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#9E5316] rounded-lg hover:bg-[#864511]"
          >
            <Printer className="w-4 h-4" />
            Print Thermal Bill
          </button>
        </>
      }
    >
      <div className="bg-[#FDFBF7] border border-[#E8DFD1] rounded-xl p-5 text-slate-800 space-y-4">
        {order.paymentStatus === 'Paid' && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            Payment settled via {order.paymentMethod}
            {order.inventoryDeducted ? ' • Recipe stock auto-deducted' : ''}
          </div>
        )}

        <div className="flex items-center justify-between border-b border-dashed border-slate-300 pb-4">
          <BrandMark variant="light" size="sm" subtitle={outlet?.city || 'Fine Dining'} />
          <div className="text-right text-[11px] text-slate-500">
            <div className="font-semibold text-slate-800">
              {settings.invoicePrefix}-{order.orderNumber.replace('ORD-', '')}
            </div>
            <div>{formatDateTime(order.createdAt)}</div>
          </div>
        </div>

        <div className="text-xs text-slate-600 space-y-0.5">
          <div className="font-semibold text-slate-900">{settings.restaurantName}</div>
          <div>{outlet?.address}</div>
          <div>
            GSTIN: <span className="font-mono">{settings.gstNumber}</span> • FSSAI:{' '}
            <span className="font-mono">{settings.fssaiLicense}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs bg-white p-3 rounded-lg border border-slate-200">
          <div>
            <span className="text-slate-400">Customer:</span>{' '}
            <span className="font-medium text-slate-800">{order.customerName}</span>
          </div>
          <div>
            <span className="text-slate-400">Type:</span>{' '}
            <span className="font-medium text-slate-800">
              {order.orderType} {order.tableNumber ? `(${order.tableNumber})` : ''}
            </span>
          </div>
        </div>

        <div className="border-t border-b border-dashed border-slate-300 py-3 space-y-2">
          <div className="flex justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <span>Item</span>
            <span>Amount</span>
          </div>
          {order.items.map((item) => {
            const unit = item.price + (item.customizationPrice || 0);
            return (
              <div key={item.cartItemId} className="flex justify-between text-xs">
                <div>
                  <span className="font-medium text-slate-800">
                    {item.quantity} × {item.name}
                  </span>
                  {item.customization && (
                    <div className="text-[11px] text-slate-500">+ {item.customization}</div>
                  )}
                </div>
                <span className="font-medium text-slate-800">
                  {formatCurrency(unit * item.quantity, sym)}
                </span>
              </div>
            );
          })}
        </div>

        <div className="space-y-1.5 text-xs">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span>{formatCurrency(order.subtotal, sym)}</span>
          </div>
          {order.discountTotal > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Discount</span>
              <span>-{formatCurrency(order.discountTotal, sym)}</span>
            </div>
          )}
          <div className="flex justify-between text-slate-600">
            <span>GST (CGST + SGST)</span>
            <span>{formatCurrency(order.taxTotal, sym)}</span>
          </div>
          <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
            <span>Grand Total</span>
            <span>{formatCurrency(order.grandTotal, sym)}</span>
          </div>
        </div>

        {order.splitBreakdown && (
          <div className="text-[11px] text-slate-500 bg-white px-3 py-2 rounded-lg border border-slate-200">
            Split: Cash {formatCurrency(order.splitBreakdown.cash, sym)} • UPI{' '}
            {formatCurrency(order.splitBreakdown.upi, sym)} • Card{' '}
            {formatCurrency(order.splitBreakdown.card, sym)}
          </div>
        )}

        <div className="text-center pt-2 border-t border-dashed border-slate-300">
          <p className="text-xs text-slate-500">{settings.invoiceFooter}</p>
        </div>
      </div>
    </Modal>
  );
};
