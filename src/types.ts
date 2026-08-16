export interface Product {
  id: number;
  name: string;
  internalStockName?: string;
  category: string;
  stock: number;
  mrp: number;
  sellingPrice: number;
  costPrice?: number; // Wholesale price / price per piece
  lastSupplier?: string;
  entryDate?: string;
  date?: string;
}

export interface CartItem {
  id: number;
  productId?: number;
  desc: string;
  qty: number;
  mrp: number;
  rate: number;
  disc: number; // discount amount in ₹
  net: number; // calculated net price
}

export interface Customer {
  id: number;
  name: string;
  mobile: string;
  addr: string;
  totalSpent: number;
  totalCreditDue: number;
}

export interface Bill {
  id: number;
  invId: string;
  customer: {
    name: string;
    mob: string;
    addr: string;
  };
  items: CartItem[];
  subtotal: number;
  discount: number;
  total: number;
  paidAmount: number;
  balance: number; // total - paidAmount
  paymentMethod: 'Cash' | 'UPI' | 'Card' | 'Credit / Dues';
  date: string;
  timestamp: number;
}

export interface SupplierItem {
  id: number;
  productName: string;
  internalStockName?: string;
  inventoryName?: string;
  category?: string;
  pricePerPiece: number;
  mrp?: number;
  sellingPrice?: number;
  qty: number;
  total: number;
}

export interface SupplierPaymentRecord {
  id: number;
  date: string;
  amount: number;
  paymentMode?: string;
  note?: string;
}

export interface Supplier {
  id: number;
  name: string;
  contact: string;
  date: string;
  billAmt: number;
  paidAmt: number;
  lastPaymentDate?: string;
  paymentDate?: string;
  items?: SupplierItem[];
  payments?: SupplierPaymentRecord[];
}

export interface Expense {
  id: number;
  date: string;
  desc: string;
  amount: number;
  paymentMode?: string;
}

export interface CreditRecord {
  id: number;
  customerName: string;
  customerMobile: string;
  invId?: string;
  date: string;
  type: 'CREDIT_GIVEN' | 'PAYMENT_COLLECTED';
  amount: number;
  note: string;
  remainingBalance: number;
}

export interface ActivityLogItem {
  id: number;
  title: string;
  detail: string;
  icon: string;
  tone: 'blue' | 'green' | 'red' | 'amber' | 'purple' | 'slate';
  date: string;
  timestamp?: number;
  type?: 'SALE_COMPLETED' | 'BILL_MODIFIED' | 'CATEGORY_ADDED' | 'STOCK_ADDED' | 'SUPPLIER_BILL_ADDED' | 'DUE_PAID' | 'SUPPLIER_PAID' | 'EXPENSE_ADDED' | 'DELETION' | 'OTHER';
  invId?: string;
  amount?: number;
  extra?: string;
}
