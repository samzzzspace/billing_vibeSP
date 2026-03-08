import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, Bill } from '../db/db';
import { format } from 'date-fns';
import { Search, Trash2, Eye, X, Printer } from 'lucide-react';

export function History() {
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedBill, setSelectedBill] = useState<Bill | null>(null);

  const bills = useLiveQuery(async () => {
    let collection = db.bills.orderBy('date').reverse();
    
    const allBills = await collection.toArray();
    
    return allBills.filter(bill => {
      const matchesSearch = 
        bill.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        bill.customerPhone.includes(searchTerm) ||
        bill.billNumber.toLowerCase().includes(searchTerm.toLowerCase());
        
      const matchesDate = dateFilter ? format(bill.date, 'yyyy-MM-dd') === dateFilter : true;
      
      return matchesSearch && matchesDate;
    });
  }, [searchTerm, dateFilter]);

  const handleDelete = async (id?: number) => {
    if (!id) return;
    if (window.confirm('Are you sure you want to delete this bill?')) {
      await db.bills.delete(id);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8 print:hidden">
        <h2 className="text-2xl font-bold text-slate-800">Billing History</h2>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-8 print:hidden">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by customer name, phone, or bill number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="w-full md:w-48">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden print:hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-sm">
                <th className="px-6 py-4 font-medium">Bill No.</th>
                <th className="px-6 py-4 font-medium">Date</th>
                <th className="px-6 py-4 font-medium">Customer</th>
                <th className="px-6 py-4 font-medium">Phone</th>
                <th className="px-6 py-4 font-medium text-right">Total Amount</th>
                <th className="px-6 py-4 font-medium text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {bills?.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    No bills found.
                  </td>
                </tr>
              ) : (
                bills?.map((bill) => (
                  <tr key={bill.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-medium text-slate-900">{bill.billNumber}</td>
                    <td className="px-6 py-4 text-slate-600">{format(bill.date, 'dd MMM yyyy, hh:mm a')}</td>
                    <td className="px-6 py-4 text-slate-900">{bill.customerName}</td>
                    <td className="px-6 py-4 text-slate-600">{bill.customerPhone}</td>
                    <td className="px-6 py-4 text-right font-medium text-slate-900">
                      ₹{bill.grandTotal.toFixed(2)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center space-x-3">
                        <button
                          onClick={() => setSelectedBill(bill)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="View / Print"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(bill.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedBill && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 print:p-0 print:bg-transparent print:static print:block">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col print:max-w-full print:shadow-none print:h-auto print-area">
            <div className="flex justify-between items-center p-6 border-b border-slate-200 print:hidden">
              <h3 className="text-xl font-bold text-slate-800">Bill Details</h3>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handlePrint}
                  className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                  title="Print"
                >
                  <Printer className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setSelectedBill(null)}
                  className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            
            <div className="p-8 overflow-y-auto print:overflow-visible">
              <div className="flex justify-between items-start mb-8">
                <div>
                  <h1 className="text-3xl font-bold text-blue-600 tracking-tight">BILLING</h1>
                  <p className="text-sm text-slate-500 mt-1">Tax Invoice</p>
                </div>
                <div className="text-right text-sm text-slate-600">
                  <p className="font-medium text-slate-900 mb-1">Bill No: {selectedBill.billNumber}</p>
                  <p>Date: {format(selectedBill.date, 'dd/MM/yyyy')}</p>
                  <p>Time: {format(selectedBill.date, 'hh:mm a')}</p>
                </div>
              </div>

              <div className="text-sm mb-8">
                <h4 className="font-semibold text-slate-800 mb-2">Bill To:</h4>
                <p className="font-medium text-slate-900">{selectedBill.customerName}</p>
                <p className="text-slate-600">Ph: {selectedBill.customerPhone}</p>
                {selectedBill.customerAddress && <p className="text-slate-600">{selectedBill.customerAddress}</p>}
                {selectedBill.customerGstNumber && <p className="text-slate-600 font-mono mt-1">GSTIN: {selectedBill.customerGstNumber}</p>}
              </div>

              <table className="w-full text-sm mb-8">
                <thead>
                  <tr className="border-b-2 border-slate-200 text-slate-800">
                    <th className="py-2 text-left font-semibold">Item</th>
                    <th className="py-2 text-center font-semibold">Qty</th>
                    <th className="py-2 text-right font-semibold">Price</th>
                    <th className="py-2 text-right font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedBill.items.map((item, index) => (
                    <tr key={index}>
                      <td className="py-3">
                        <p className="font-medium text-slate-900">{item.name}</p>
                        {item.gst > 0 && <p className="text-xs text-slate-500">GST: {item.gst}%</p>}
                      </td>
                      <td className="py-3 text-center text-slate-700">{item.quantity}</td>
                      <td className="py-3 text-right text-slate-700">₹{item.price.toFixed(2)}</td>
                      <td className="py-3 text-right font-medium text-slate-900">₹{item.total.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="space-y-2 text-sm ml-auto w-64">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>₹{selectedBill.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>GST Total</span>
                  <span>₹{selectedBill.gstTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center pt-4 border-t border-slate-200 mt-4">
                  <span className="text-lg font-bold text-slate-900">Grand Total</span>
                  <span className="text-2xl font-bold text-blue-600">₹{selectedBill.grandTotal.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
