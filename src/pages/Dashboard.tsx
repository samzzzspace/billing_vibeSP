import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { startOfDay, endOfDay } from 'date-fns';
import { Receipt, IndianRupee, Users, Package } from 'lucide-react';

export function Dashboard() {
  const stats = useLiveQuery(async () => {
    const today = new Date();
    const start = startOfDay(today);
    const end = endOfDay(today);

    const totalBills = await db.bills.count();
    const todayBills = await db.bills.where('date').between(start, end).toArray();
    const todayRevenue = todayBills.reduce((sum, bill) => sum + bill.grandTotal, 0);
    const totalCustomers = await db.customers.count();
    const totalProducts = await db.products.count();

    return { totalBills, todayRevenue, totalCustomers, totalProducts };
  });

  if (!stats) return (
    <div className="p-8 flex items-center justify-center h-full">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
    </div>
  );

  const cards = [
    { title: 'Total Bills', value: stats.totalBills, icon: Receipt, gradient: 'from-blue-500 to-blue-600' },
    { title: "Today's Revenue", value: `₹${stats.todayRevenue.toFixed(2)}`, icon: IndianRupee, gradient: 'from-blue-600 to-indigo-600' },
    { title: 'Total Customers', value: stats.totalCustomers, icon: Users, gradient: 'from-indigo-500 to-indigo-600' },
    { title: 'Total Products', value: stats.totalProducts, icon: Package, gradient: 'from-sky-500 to-blue-500' },
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <h2 className="text-2xl font-bold text-slate-800 mb-8">Dashboard</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, i) => (
          <div key={i} className={`bg-gradient-to-br ${card.gradient} rounded-2xl p-6 text-white shadow-lg shadow-blue-500/20 transition-transform hover:-translate-y-1`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-blue-100 font-medium">{card.title}</h3>
              <div className="p-2 bg-white/20 rounded-lg">
                <card.icon className="w-6 h-6 text-white" />
              </div>
            </div>
            <p className="text-3xl font-bold">{card.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
