import { useState, useEffect, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, Customer, Product, BillItem } from '../db/db';
import { Plus, Trash2, Save, Printer, Search, Check } from 'lucide-react';
import { format } from 'date-fns';

export function Billing() {
  // Customer State
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerGstNumber, setCustomerGstNumber] = useState('');
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState(false);

  // Bill Items State
  const [items, setItems] = useState<BillItem[]>([]);
  
  // Current Item Input State
  const [currentItemName, setCurrentItemName] = useState('');
  const [currentItemPrice, setCurrentItemPrice] = useState('');
  const [currentItemQty, setCurrentItemQty] = useState('1');
  const [currentItemGst, setCurrentItemGst] = useState('0');
  const [showProductSuggestions, setShowProductSuggestions] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<number | undefined>();

  const printRef = useRef<HTMLDivElement>(null);

  // Queries
  const customers = useLiveQuery(() => db.customers.toArray());
  const products = useLiveQuery(() => db.products.toArray());

  // Derived State
  const filteredCustomers = customers?.filter(c => 
    c.name.toLowerCase().includes(customerName.toLowerCase()) ||
    c.phone.includes(customerName)
  ) || [];

  const filteredProducts = products?.filter(p => 
    p.name.toLowerCase().includes(currentItemName.toLowerCase())
  ) || [];

  const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const gstTotal = items.reduce((sum, item) => sum + ((item.price * item.quantity * item.gst) / 100), 0);
  const grandTotal = subtotal + gstTotal;

  const handleSelectCustomer = (customer: Customer) => {
    setCustomerName(customer.name);
    setCustomerPhone(customer.phone);
    setCustomerAddress(customer.address || '');
    setCustomerGstNumber(customer.gstNumber || '');
    setShowCustomerSuggestions(false);
  };

  const handleSelectProduct = (product: Product) => {
    setCurrentItemName(product.name);
    setCurrentItemPrice(product.price.toString());
    setCurrentItemGst(product.gst.toString());
    setSelectedProductId(product.id);
    setShowProductSuggestions(false);
  };

  const handleAddItem = () => {
    if (!currentItemName || !currentItemPrice || !currentItemQty) return;

    const price = parseFloat(currentItemPrice);
    const qty = parseFloat(currentItemQty);
    const gst = parseFloat(currentItemGst) || 0;

    const newItem: BillItem = {
      productId: selectedProductId,
      name: currentItemName,
      price,
      quantity: qty,
      gst,
      total: price * qty + ((price * qty * gst) / 100)
    };

    setItems([...items, newItem]);
    
    // Reset current item inputs
    setCurrentItemName('');
    setCurrentItemPrice('');
    setCurrentItemQty('1');
    setCurrentItemGst('0');
    setSelectedProductId(undefined);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleSaveBill = async () => {
    if (!customerName || !customerPhone) {
      alert('Please enter customer name and phone number.');
      return;
    }
    if (items.length === 0) {
      alert('Please add at least one item to the bill.');
      return;
    }

    // Save customer if new
    let customerId;
    const existingCustomer = await db.customers.where('phone').equals(customerPhone).first();
    if (existingCustomer) {
      customerId = existingCustomer.id;
      // Update details if changed
      await db.customers.update(existingCustomer.id!, {
        name: customerName,
        address: customerAddress,
        gstNumber: customerGstNumber
      });
    } else {
      customerId = await db.customers.add({
        name: customerName,
        phone: customerPhone,
        address: customerAddress,
        gstNumber: customerGstNumber
      });
    }

    // Generate Bill Number
    const count = await db.bills.count();
    const billNumber = `INV-${format(new Date(), 'yyyyMMdd')}-${(count + 1).toString().padStart(4, '0')}`;

    // Save Bill
    const billId = await db.bills.add({
      billNumber,
      date: new Date(),
      customerId,
      customerName,
      customerPhone,
      customerAddress,
      customerGstNumber,
      items,
      subtotal,
      gstTotal,
      grandTotal
    });

    alert(`Bill saved successfully! Bill No: ${billNumber}`);
    
    // Reset form
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setCustomerGstNumber('');
    setItems([]);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="p-8 max-w-7xl mx-auto flex flex-col lg:flex-row gap-8">
      {/* Left Column: Input Forms (Hidden during print) */}
      <div className="flex-1 space-y-6 print:hidden">
        <h2 className="text-2xl font-bold text-slate-800 mb-6">New Bill</h2>

        {/* Customer Details Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Customer Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="relative">
              <label className="block text-sm font-medium text-slate-700 mb-1">Customer Name *</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  setShowCustomerSuggestions(true);
                }}
                onFocus={() => setShowCustomerSuggestions(true)}
                onBlur={() => setTimeout(() => setShowCustomerSuggestions(false), 200)}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Search or enter name"
              />
              {showCustomerSuggestions && customerName && filteredCustomers.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-auto">
                  {filteredCustomers.map(c => (
                    <div
                      key={c.id}
                      className="px-4 py-2 hover:bg-slate-50 cursor-pointer flex justify-between items-center"
                      onMouseDown={() => handleSelectCustomer(c)}
                    >
                      <span className="font-medium text-slate-800">{c.name}</span>
                      <span className="text-sm text-slate-500">{c.phone}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number *</label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="10-digit number"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Address (Optional)</label>
              <input
                type="text"
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Full address"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">GST Number (Optional)</label>
              <input
                type="text"
                value={customerGstNumber}
                onChange={(e) => setCustomerGstNumber(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono uppercase"
                placeholder="e.g. 22AAAAA0000A1Z5"
              />
            </div>
          </div>
        </div>

        {/* Add Item Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Add Item</h3>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-4 relative">
              <label className="block text-sm font-medium text-slate-700 mb-1">Item Name</label>
              <input
                type="text"
                value={currentItemName}
                onChange={(e) => {
                  setCurrentItemName(e.target.value);
                  setShowProductSuggestions(true);
                  setSelectedProductId(undefined);
                }}
                onFocus={() => setShowProductSuggestions(true)}
                onBlur={() => setTimeout(() => setShowProductSuggestions(false), 200)}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Search product..."
              />
              {showProductSuggestions && currentItemName && filteredProducts.length > 0 && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-auto">
                  {filteredProducts.map(p => (
                    <div
                      key={p.id}
                      className="px-4 py-2 hover:bg-slate-50 cursor-pointer flex justify-between items-center"
                      onMouseDown={() => handleSelectProduct(p)}
                    >
                      <span className="font-medium text-slate-800">{p.name}</span>
                      <span className="text-sm text-slate-500">₹{p.price}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Price</label>
              <input
                type="number"
                value={currentItemPrice}
                onChange={(e) => setCurrentItemPrice(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0.00"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Qty</label>
              <input
                type="number"
                value={currentItemQty}
                onChange={(e) => setCurrentItemQty(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                min="1"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">GST %</label>
              <input
                type="number"
                value={currentItemGst}
                onChange={(e) => setCurrentItemGst(e.target.value)}
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="0"
              />
            </div>
            <div className="md:col-span-2">
              <button
                onClick={handleAddItem}
                disabled={!currentItemName || !currentItemPrice || !currentItemQty}
                className="w-full bg-blue-600 text-white px-4 py-2 rounded-xl font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center h-[42px]"
              >
                <Plus className="w-5 h-5 mr-1" /> Add
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Invoice Preview (Visible during print) */}
      <div className="flex-1 lg:max-w-md xl:max-w-lg">
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden sticky top-8 print-area print:shadow-none print:border-none print:w-full print:max-w-full">
          {/* Invoice Header */}
          <div className="p-6 border-b border-slate-200 bg-slate-50 print:bg-white">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h1 className="text-3xl font-bold text-blue-600 tracking-tight">BILLING</h1>
                <p className="text-sm text-slate-500 mt-1">Tax Invoice</p>
              </div>
              <div className="text-right text-sm text-slate-600">
                <p>Date: {format(new Date(), 'dd/MM/yyyy')}</p>
                <p>Time: {format(new Date(), 'hh:mm a')}</p>
              </div>
            </div>

            <div className="text-sm">
              <h4 className="font-semibold text-slate-800 mb-1">Bill To:</h4>
              {customerName ? (
                <>
                  <p className="font-medium text-slate-900">{customerName}</p>
                  <p className="text-slate-600">Ph: {customerPhone}</p>
                  {customerAddress && <p className="text-slate-600">{customerAddress}</p>}
                  {customerGstNumber && <p className="text-slate-600 font-mono mt-1">GSTIN: {customerGstNumber}</p>}
                </>
              ) : (
                <p className="text-slate-400 italic">Customer details pending...</p>
              )}
            </div>
          </div>

          {/* Invoice Items */}
          <div className="p-6 min-h-[300px]">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b-2 border-slate-200 text-slate-800">
                  <th className="py-2 text-left font-semibold">Item</th>
                  <th className="py-2 text-center font-semibold">Qty</th>
                  <th className="py-2 text-right font-semibold">Price</th>
                  <th className="py-2 text-right font-semibold">Total</th>
                  <th className="py-2 text-center print:hidden"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400 italic">
                      No items added yet.
                    </td>
                  </tr>
                ) : (
                  items.map((item, index) => (
                    <tr key={index} className="group">
                      <td className="py-3">
                        <p className="font-medium text-slate-900">{item.name}</p>
                        {item.gst > 0 && <p className="text-xs text-slate-500">GST: {item.gst}%</p>}
                      </td>
                      <td className="py-3 text-center text-slate-700">{item.quantity}</td>
                      <td className="py-3 text-right text-slate-700">₹{item.price.toFixed(2)}</td>
                      <td className="py-3 text-right font-medium text-slate-900">₹{item.total.toFixed(2)}</td>
                      <td className="py-3 text-center print:hidden">
                        <button
                          onClick={() => handleRemoveItem(index)}
                          className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Invoice Totals */}
          <div className="p-6 bg-slate-50 border-t border-slate-200 print:bg-white">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST Total</span>
                <span>₹{gstTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center pt-4 border-t border-slate-200 mt-4">
                <span className="text-lg font-bold text-slate-900">Grand Total</span>
                <span className="text-2xl font-bold text-blue-600">₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons (Hidden during print) */}
          <div className="p-6 border-t border-slate-200 bg-white print:hidden grid grid-cols-2 gap-4">
            <button
              onClick={handlePrint}
              disabled={items.length === 0}
              className="flex items-center justify-center px-4 py-3 border-2 border-slate-200 text-slate-700 font-medium rounded-xl hover:bg-slate-50 hover:border-slate-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Printer className="w-5 h-5 mr-2" /> Print Bill
            </button>
            <button
              onClick={handleSaveBill}
              disabled={items.length === 0 || !customerName || !customerPhone}
              className="flex items-center justify-center px-4 py-3 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-colors shadow-sm shadow-blue-600/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-5 h-5 mr-2" /> Save Bill
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
