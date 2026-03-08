import Dexie, { type EntityTable } from 'dexie';

export interface Customer {
  id?: number;
  name: string;
  phone: string;
  address?: string;
  gstNumber?: string;
}

export interface Product {
  id?: number;
  name: string;
  price: number;
  gst: number; // percentage
  category?: string;
}

export interface BillItem {
  productId?: number;
  name: string;
  quantity: number;
  price: number;
  gst: number;
  total: number;
}

export interface Bill {
  id?: number;
  billNumber: string;
  date: Date;
  customerId?: number;
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  customerGstNumber?: string;
  items: BillItem[];
  subtotal: number;
  gstTotal: number;
  grandTotal: number;
}

const db = new Dexie('BillingDB') as Dexie & {
  customers: EntityTable<Customer, 'id'>;
  products: EntityTable<Product, 'id'>;
  bills: EntityTable<Bill, 'id'>;
};

db.version(1).stores({
  customers: '++id, name, phone',
  products: '++id, name, category',
  bills: '++id, billNumber, date, customerName, customerPhone',
});

// Pre-populate products if empty
db.on('populate', () => {
  db.products.bulkAdd([
    { name: 'Rice', price: 50, gst: 5, category: 'Grocery' },
    { name: 'Sugar', price: 40, gst: 5, category: 'Grocery' },
    { name: 'Milk', price: 30, gst: 0, category: 'Dairy' },
    { name: 'Tea Powder', price: 120, gst: 5, category: 'Grocery' },
    { name: 'Biscuits', price: 20, gst: 12, category: 'Snacks' },
    { name: 'Oil', price: 150, gst: 5, category: 'Grocery' },
    { name: 'Soap', price: 35, gst: 18, category: 'Personal Care' },
    { name: 'Shampoo', price: 180, gst: 18, category: 'Personal Care' },
  ]);
});

export { db };
