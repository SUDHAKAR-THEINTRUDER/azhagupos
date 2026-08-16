import React, { useState, useEffect, useRef } from 'react';
import { NavSection, SidebarNav } from './components/SidebarNav';
import { Header } from './components/Header';
import { LoginView } from './components/LoginView';
import { BillingView } from './components/BillingView';
import { DashboardView } from './components/DashboardView';
import { InventoryView } from './components/InventoryView';
import { CreditLogView } from './components/CreditLogView';
import { SuppliersView } from './components/SuppliersView';
import { ExpensesView } from './components/ExpensesView';
import { CustomersView } from './components/CustomersView';
import { SalesLogView } from './components/SalesLogView';
import { CategoriesView } from './components/CategoriesView';
import { ReportsView } from './components/ReportsView';
import { InternalStockView } from './components/InternalStockView';
import { ActivityLogView } from './components/ActivityLogView';

import {
  Product,
  Customer,
  Supplier,
  Expense,
  Bill,
  CreditRecord,
  ActivityLogItem,
} from './types';

import {
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS,
  INITIAL_CREDIT_LOGS,
  INITIAL_BILLS,
  INITIAL_SUPPLIERS,
  INITIAL_EXPENSES,
  INITIAL_ACTIVITIES,
} from './utils/initialData';
import { saveCollectionState, subscribeCollectionState, fetchCollectionState, resetAllStoreDataToFresh } from './lib/api';
import { isDateToday } from './utils/dateUtils';


export function App() {
  // Login Authentication State - session-based by default.
  // A user must re-enter credentials after closing the app/tab unless they explicitly choose "Remember me" for prefill only.
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return sessionStorage.getItem('az_logged_in') === 'true';
  });

  useEffect(() => {
    // Prevent stale cached login flags from auto-signing the user back in.
    sessionStorage.removeItem('az_logged_in');
  }, []);

  const [currentSection, setCurrentSection] = useState<NavSection>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [products, setProducts] = useState<Product[]>(() => INITIAL_PRODUCTS);

  const [bills, setBills] = useState<Bill[]>(() => INITIAL_BILLS);

  const [suppliers, setSuppliers] = useState<Supplier[]>(() => INITIAL_SUPPLIERS);

  const [expenses, setExpenses] = useState<Expense[]>(() => INITIAL_EXPENSES);

  const [customers, setCustomers] = useState<Customer[]>(() => INITIAL_CUSTOMERS);

  const [categories, setCategories] = useState<string[]>(() => INITIAL_CATEGORIES);

  const [creditLogs, setCreditLogs] = useState<CreditRecord[]>(() => INITIAL_CREDIT_LOGS);

  const [activities, setActivities] = useState<ActivityLogItem[]>(() => INITIAL_ACTIVITIES);

  const [nextInvNum, setNextInvNum] = useState<number>(1);

  const isRemoteUpdateRef = useRef<Record<string, boolean>>({});
  // Start with false so initial mount effects do NOT overwrite cloud Firestore
  const isLoadedRef = useRef<Record<string, boolean>>({
    products: false,
    bills: false,
    suppliers: false,
    expenses: false,
    customers: false,
    categories: false,
    creditLogs: false,
    activities: false,
    nextInvNum: false,
  });

  // Track last sent data to detect echo-back from Firebase
  const lastSentDataRef = useRef<Record<string, any>>({});

  // Helper to detect if incoming Firebase data is an echo of what we just sent
  const isEcho = (collectionName: string, incomingData: any): boolean => {
    const lastSent = lastSentDataRef.current[collectionName];
    if (!lastSent) return false;
    try {
      return JSON.stringify(lastSent) === JSON.stringify(incomingData);
    } catch {
      return false;
    }
  };

  const resolveNextInvoiceNumber = (remoteValue: number | null | undefined): number => {
    const parsed = Number(remoteValue);
    if (!Number.isFinite(parsed) || parsed < 1) {
      return 1;
    }
    return Math.max(1, Math.floor(parsed));
  };

  // Initialize from Firestore as the canonical store.
  // Local persistence is only a cache; it must never wipe or overwrite the remote database.
  useEffect(() => {
    Promise.all([
      fetchCollectionState('products', INITIAL_PRODUCTS),
      fetchCollectionState('bills', INITIAL_BILLS),
      fetchCollectionState('suppliers', INITIAL_SUPPLIERS),
      fetchCollectionState('expenses', INITIAL_EXPENSES),
      fetchCollectionState('customers', INITIAL_CUSTOMERS),
      fetchCollectionState('categories', INITIAL_CATEGORIES),
      fetchCollectionState('creditLogs', INITIAL_CREDIT_LOGS),
      fetchCollectionState('activities', INITIAL_ACTIVITIES),
      fetchCollectionState('nextInvNum', 1),
    ]).then(([p, b, s, e, c, cat, cl, a, nin]) => {
      isRemoteUpdateRef.current['products'] = true;
      isLoadedRef.current['products'] = true;
      setProducts(Array.isArray(p) ? p : INITIAL_PRODUCTS);

      isRemoteUpdateRef.current['bills'] = true;
      isLoadedRef.current['bills'] = true;
      setBills(Array.isArray(b) ? b : INITIAL_BILLS);

      isRemoteUpdateRef.current['suppliers'] = true;
      isLoadedRef.current['suppliers'] = true;
      setSuppliers(Array.isArray(s) ? s : INITIAL_SUPPLIERS);

      isRemoteUpdateRef.current['expenses'] = true;
      isLoadedRef.current['expenses'] = true;
      setExpenses(Array.isArray(e) ? e : INITIAL_EXPENSES);

      isRemoteUpdateRef.current['customers'] = true;
      isLoadedRef.current['customers'] = true;
      setCustomers(Array.isArray(c) ? c : INITIAL_CUSTOMERS);

      isRemoteUpdateRef.current['categories'] = true;
      isLoadedRef.current['categories'] = true;
      setCategories(Array.isArray(cat) ? cat : INITIAL_CATEGORIES);

      isRemoteUpdateRef.current['creditLogs'] = true;
      isLoadedRef.current['creditLogs'] = true;
      setCreditLogs(Array.isArray(cl) ? cl : INITIAL_CREDIT_LOGS);

      isRemoteUpdateRef.current['activities'] = true;
      isLoadedRef.current['activities'] = true;
      setActivities(Array.isArray(a) ? a : INITIAL_ACTIVITIES);

      const resolvedNextInv = resolveNextInvoiceNumber(nin);

      isRemoteUpdateRef.current['nextInvNum'] = true;
      isLoadedRef.current['nextInvNum'] = true;
      setNextInvNum(resolvedNextInv);
    }).catch(() => {
      isLoadedRef.current['products'] = true;
      isLoadedRef.current['bills'] = true;
      isLoadedRef.current['suppliers'] = true;
      isLoadedRef.current['expenses'] = true;
      isLoadedRef.current['customers'] = true;
      isLoadedRef.current['categories'] = true;
      isLoadedRef.current['creditLogs'] = true;
      isLoadedRef.current['activities'] = true;
      isLoadedRef.current['nextInvNum'] = true;
    });
  }, []);

  // Real-time synchronization listeners across all devices
  useEffect(() => {
    const unsubs = [
      subscribeCollectionState<Product[]>('products', (data, exists) => {
        // Skip if this is an echo of data we just sent
        if (isEcho('products', data)) return;

        if (exists && data !== null && data !== undefined) {
          isRemoteUpdateRef.current['products'] = true;
          isLoadedRef.current['products'] = true;
          setProducts(data);
        } else if (!exists && !isLoadedRef.current['products']) {
          isLoadedRef.current['products'] = true;
          saveCollectionState('products', products);
        }
      }),
      subscribeCollectionState<Bill[]>('bills', (data, exists) => {
        // Skip if this is an echo of data we just sent
        if (isEcho('bills', data)) return;

        if (exists && data !== null && data !== undefined) {
          isRemoteUpdateRef.current['bills'] = true;
          isLoadedRef.current['bills'] = true;
          setBills(data);
        } else if (!exists && !isLoadedRef.current['bills']) {
          isLoadedRef.current['bills'] = true;
          saveCollectionState('bills', bills);
        }
      }),
      subscribeCollectionState<Supplier[]>('suppliers', (data, exists) => {
        // Skip if this is an echo of data we just sent
        if (isEcho('suppliers', data)) return;

        if (exists && data !== null && data !== undefined) {
          isRemoteUpdateRef.current['suppliers'] = true;
          isLoadedRef.current['suppliers'] = true;
          setSuppliers(data);
        } else if (!exists && !isLoadedRef.current['suppliers']) {
          isLoadedRef.current['suppliers'] = true;
          saveCollectionState('suppliers', suppliers);
        }
      }),
      subscribeCollectionState<Expense[]>('expenses', (data, exists) => {
        // Skip if this is an echo of data we just sent
        if (isEcho('expenses', data)) return;

        if (exists && data !== null && data !== undefined) {
          isRemoteUpdateRef.current['expenses'] = true;
          isLoadedRef.current['expenses'] = true;
          setExpenses(data);
        } else if (!exists && !isLoadedRef.current['expenses']) {
          isLoadedRef.current['expenses'] = true;
          saveCollectionState('expenses', expenses);
        }
      }),
      subscribeCollectionState<Customer[]>('customers', (data, exists) => {
        // Skip if this is an echo of data we just sent
        if (isEcho('customers', data)) return;

        if (exists && data !== null && data !== undefined) {
          isRemoteUpdateRef.current['customers'] = true;
          isLoadedRef.current['customers'] = true;
          setCustomers(data);
        } else if (!exists && !isLoadedRef.current['customers']) {
          isLoadedRef.current['customers'] = true;
          saveCollectionState('customers', customers);
        }
      }),
      subscribeCollectionState<string[]>('categories', (data, exists) => {
        // Skip if this is an echo of data we just sent
        if (isEcho('categories', data)) return;

        if (exists && data !== null && data !== undefined) {
          isRemoteUpdateRef.current['categories'] = true;
          isLoadedRef.current['categories'] = true;
          setCategories(data);
        } else if (!exists && !isLoadedRef.current['categories']) {
          isLoadedRef.current['categories'] = true;
          saveCollectionState('categories', categories);
        }
      }),
      subscribeCollectionState<CreditRecord[]>('creditLogs', (data, exists) => {
        // Skip if this is an echo of data we just sent
        if (isEcho('creditLogs', data)) return;

        if (exists && data !== null && data !== undefined) {
          isRemoteUpdateRef.current['creditLogs'] = true;
          isLoadedRef.current['creditLogs'] = true;
          setCreditLogs(data);
        } else if (!exists && !isLoadedRef.current['creditLogs']) {
          isLoadedRef.current['creditLogs'] = true;
          saveCollectionState('creditLogs', creditLogs);
        }
      }),
      subscribeCollectionState<ActivityLogItem[]>('activities', (data, exists) => {
        // Skip if this is an echo of data we just sent
        if (isEcho('activities', data)) return;

        if (exists && data !== null && data !== undefined) {
          isRemoteUpdateRef.current['activities'] = true;
          isLoadedRef.current['activities'] = true;
          setActivities(data);
        } else if (!exists && !isLoadedRef.current['activities']) {
          isLoadedRef.current['activities'] = true;
          saveCollectionState('activities', activities);
        }
      }),
      subscribeCollectionState<number>('nextInvNum', (data, exists) => {
        // Skip if this is an echo of data we just sent
        if (isEcho('nextInvNum', data)) return;

        if (exists && data !== null && data !== undefined) {
          const remoteNextInv = Number(data) || 1;
          const resolvedNextInv = Math.max(1, remoteNextInv);

          isRemoteUpdateRef.current['nextInvNum'] = true;
          isLoadedRef.current['nextInvNum'] = true;
          setNextInvNum(resolvedNextInv);
        } else if (!exists && !isLoadedRef.current['nextInvNum']) {
          isLoadedRef.current['nextInvNum'] = true;
          saveCollectionState('nextInvNum', nextInvNum);
        }
      }),
    ];

    return () => {
      unsubs.forEach((unsub) => unsub && unsub());
    };
  }, []);

  // Sync state changes to the canonical database only.
  useEffect(() => {
    if (isRemoteUpdateRef.current['products']) {
      isRemoteUpdateRef.current['products'] = false;
    } else if (isLoadedRef.current['products']) {
      lastSentDataRef.current['products'] = products;
      saveCollectionState('products', products);
    }
  }, [products]);

  useEffect(() => {
    if (isRemoteUpdateRef.current['bills']) {
      isRemoteUpdateRef.current['bills'] = false;
    } else if (isLoadedRef.current['bills']) {
      lastSentDataRef.current['bills'] = bills;
      saveCollectionState('bills', bills);
    }
  }, [bills]);

  useEffect(() => {
    if (isRemoteUpdateRef.current['suppliers']) {
      isRemoteUpdateRef.current['suppliers'] = false;
    } else if (isLoadedRef.current['suppliers']) {
      lastSentDataRef.current['suppliers'] = suppliers;
      saveCollectionState('suppliers', suppliers);
    }
  }, [suppliers]);

  useEffect(() => {
    if (isRemoteUpdateRef.current['expenses']) {
      isRemoteUpdateRef.current['expenses'] = false;
    } else if (isLoadedRef.current['expenses']) {
      lastSentDataRef.current['expenses'] = expenses;
      saveCollectionState('expenses', expenses);
    }
  }, [expenses]);

  useEffect(() => {
    if (isRemoteUpdateRef.current['customers']) {
      isRemoteUpdateRef.current['customers'] = false;
    } else if (isLoadedRef.current['customers']) {
      lastSentDataRef.current['customers'] = customers;
      saveCollectionState('customers', customers);
    }
  }, [customers]);

  useEffect(() => {
    if (isRemoteUpdateRef.current['categories']) {
      isRemoteUpdateRef.current['categories'] = false;
    } else if (isLoadedRef.current['categories']) {
      lastSentDataRef.current['categories'] = categories;
      saveCollectionState('categories', categories);
    }
  }, [categories]);

  useEffect(() => {
    if (isRemoteUpdateRef.current['creditLogs']) {
      isRemoteUpdateRef.current['creditLogs'] = false;
    } else if (isLoadedRef.current['creditLogs']) {
      lastSentDataRef.current['creditLogs'] = creditLogs;
      saveCollectionState('creditLogs', creditLogs);
    }
  }, [creditLogs]);

  useEffect(() => {
    if (isRemoteUpdateRef.current['activities']) {
      isRemoteUpdateRef.current['activities'] = false;
    } else if (isLoadedRef.current['activities']) {
      lastSentDataRef.current['activities'] = activities;
      saveCollectionState('activities', activities);
    }
  }, [activities]);

  useEffect(() => {
    if (isRemoteUpdateRef.current['nextInvNum']) {
      isRemoteUpdateRef.current['nextInvNum'] = false;
    } else if (isLoadedRef.current['nextInvNum']) {
      lastSentDataRef.current['nextInvNum'] = nextInvNum;
      saveCollectionState('nextInvNum', nextInvNum);
    }
  }, [nextInvNum]);

  // Expose global reset functions for development/deployment
  useEffect(() => {
    (window as any).__azhaguResetInvoiceNumber = async () => {
      const resetNum = 1;
      setBills([]);
      setNextInvNum(resetNum);
      lastSentDataRef.current['bills'] = [];
      lastSentDataRef.current['nextInvNum'] = resetNum;
      await Promise.all([
        saveCollectionState('bills', []),
        saveCollectionState('nextInvNum', resetNum),
      ]);
      console.log('✓ Bills cleared and invoice number reset to 1 (AAM001 will be next)');
    };
    (window as any).__azhaguResetStore = handleResetStoreForDeployment;
  }, []);

  // Logout handler
  const handleLogout = () => {
    sessionStorage.removeItem('az_logged_in');
    sessionStorage.removeItem('az_remember');
    sessionStorage.removeItem('az_rem_user');
    sessionStorage.removeItem('az_rem_pass');
    setIsAuthenticated(false);
  };

  // Fresh deployment reset handler
  const handleResetStoreForDeployment = async () => {
    try {
      await resetAllStoreDataToFresh();
      setProducts([]);
      setBills([]);
      setSuppliers([]);
      setExpenses([]);
      setCustomers([]);
      setCreditLogs([]);
      setActivities([]);
      setCategories(INITIAL_CATEGORIES);
      setNextInvNum(1);
      
    } catch (err) {
      console.error('Failed to reset store database:', err);
    }
  };

  // Activity logger helper
  const addActivity = (
    title: string,
    detail: string,
    icon = 'activity',
    tone: 'blue' | 'green' | 'red' | 'amber' | 'purple' | 'slate' = 'blue',
    options?: {
      type?: ActivityLogItem['type'];
      invId?: string;
      amount?: number;
      extra?: string;
    }
  ) => {
    const now = new Date();
    const formattedDate = `${now.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })} • ${now.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })}`;

    const newAct: ActivityLogItem = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      title,
      detail,
      icon,
      tone,
      date: formattedDate,
      timestamp: Date.now(),
      type: options?.type || 'OTHER',
      invId: options?.invId,
      amount: options?.amount,
      extra: options?.extra,
    };

    setActivities(prev => {
      const updated = [newAct, ...prev];
      lastSentDataRef.current['activities'] = updated;
      void saveCollectionState('activities', updated);
      return updated;
    });
  };

  // Complete Sale handler
  const handleCompleteSale = (newBill: Bill) => {
    const billKey = `${newBill.invId}|${newBill.customer.name}|${newBill.total}|${newBill.timestamp}`;
    if ((window as any).__azhaguSaleGuard === billKey) {
      return;
    }
    (window as any).__azhaguSaleGuard = billKey;

    // 1. Deduct Product Stock from both Internal Stock & Main Inventory
    setProducts(prevProducts =>
      prevProducts.map(p => {
        const matchingItems = newBill.items.filter(i => {
          if (i.productId && i.productId === p.id) return true;
          const lineDesc = (i.desc || '').trim().toLowerCase();
          const pName = (p.name || '').trim().toLowerCase();
          const pIntName = (p.internalStockName || '').trim().toLowerCase();
          return lineDesc === pName || (pIntName && lineDesc === pIntName);
        });

        if (matchingItems.length > 0) {
          const totalSoldQty = matchingItems.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);
          return { ...p, stock: Math.max(0, (Number(p.stock) || 0) - totalSoldQty) };
        }
        return p;
      })
    );

    // 2. Update Customer Record
    let calculatedNewDue = newBill.balance;

    setCustomers(prevCustomers => {
      const targetName = (newBill.customer.name || '').trim().toLowerCase();
      const targetMob = (newBill.customer.mob || '').trim();

      const existingIndex = prevCustomers.findIndex(
        c =>
          (targetMob && targetMob !== 'N/A' && c.mobile === targetMob) ||
          (targetName && targetName !== 'walk-in customer' && c.name.trim().toLowerCase() === targetName)
      );

      if (existingIndex !== -1) {
        const updated = [...prevCustomers];
        const existing = updated[existingIndex];
        const prevDue = existing.totalCreditDue || 0;
        calculatedNewDue = prevDue + newBill.balance;
        updated[existingIndex] = {
          ...existing,
          name: newBill.customer.name && newBill.customer.name !== 'Walk-in Customer' ? newBill.customer.name : existing.name,
          mobile: newBill.customer.mob && newBill.customer.mob !== 'N/A' ? newBill.customer.mob : existing.mobile,
          addr: newBill.customer.addr || existing.addr,
          totalSpent: (existing.totalSpent || 0) + newBill.total,
          totalCreditDue: calculatedNewDue,
        };
        return updated;
      } else {
        return [
          ...prevCustomers,
          {
            id: Date.now(),
            name: newBill.customer.name || 'Walk-in Customer',
            mobile: newBill.customer.mob || 'N/A',
            addr: newBill.customer.addr || '',
            totalSpent: newBill.total,
            totalCreditDue: newBill.balance,
          },
        ];
      }
    });

    // 3. Log Credit Record if balance > 0
    if (newBill.balance > 0) {
      const newCreditRecord: CreditRecord = {
        id: Date.now(),
        customerName: newBill.customer.name || 'Walk-in Customer',
        customerMobile: newBill.customer.mob || 'N/A',
        invId: newBill.invId,
        date: newBill.date,
        type: 'CREDIT_GIVEN',
        amount: newBill.balance,
        note: `Due on invoice ${newBill.invId} (Total: ₹${newBill.total}, Paid: ₹${newBill.paidAmount})`,
        remainingBalance: calculatedNewDue,
      };
      setCreditLogs(prev => [newCreditRecord, ...prev]);
    }

    // 4. Save Bill & Increment Invoice Number
    setBills(prev => [newBill, ...prev]);
    setNextInvNum(prev => prev + 1);

    addActivity(
      'Sale Completed',
      `${newBill.invId} • ${newBill.customer.name} (₹${newBill.total})`,
      'shopping-bag',
      'green',
      {
        type: 'SALE_COMPLETED',
        invId: newBill.invId,
        amount: newBill.total,
        extra: `${newBill.items.length} items • Paid: ₹${newBill.paidAmount !== undefined ? newBill.paidAmount : (newBill.total - (newBill.balance || 0))} via ${newBill.paymentMethod || 'Cash'}`
      }
    );
  };

  // Collect Credit Payment handler
  const handleCollectCreditPayment = (
    custName: string,
    custMobile: string,
    amount: number,
    note: string
  ) => {
    let remaining = 0;

    const targetMobile = custMobile ? custMobile.trim() : '';
    const targetName = custName ? custName.trim().toLowerCase() : '';

    setCustomers(prevCustomers =>
      prevCustomers.map(c => {
        const matchesMob = targetMobile && c.mobile === targetMobile;
        const matchesName = targetName && c.name.trim().toLowerCase() === targetName;
        if (matchesMob || matchesName) {
          const newDue = Math.max(0, (c.totalCreditDue || 0) - amount);
          remaining = newDue;
          return { ...c, totalCreditDue: newDue };
        }
        return c;
      })
    );

    // Update corresponding customer unpaid bills in bills state (from oldest to newest)
    setBills(prevBills => {
      let unallocatedPayment = amount;
      const reversed = [...prevBills].reverse();
      const updatedReversed = reversed.map(bill => {
        if (unallocatedPayment <= 0) return bill;
        const matchesMob = targetMobile && bill.customer?.mob === targetMobile;
        const matchesName = targetName && bill.customer?.name?.trim().toLowerCase() === targetName;

        if ((matchesMob || matchesName) && (bill.balance || 0) > 0) {
          const curDue = bill.balance || 0;
          const curPaid = bill.paidAmount !== undefined ? bill.paidAmount : Math.max(0, (bill.total || 0) - curDue);
          const paymentForThisBill = Math.min(curDue, unallocatedPayment);

          unallocatedPayment -= paymentForThisBill;
          return {
            ...bill,
            paidAmount: curPaid + paymentForThisBill,
            balance: Math.max(0, curDue - paymentForThisBill),
          };
        }
        return bill;
      });
      return updatedReversed.reverse();
    });

    const todayStr = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const paymentRecord: CreditRecord = {
      id: Date.now(),
      customerName: custName,
      customerMobile: custMobile,
      date: todayStr,
      type: 'PAYMENT_COLLECTED',
      amount,
      note: note || 'Dues payment received',
      remainingBalance: remaining,
    };

    setCreditLogs(prev => [paymentRecord, ...prev]);
    addActivity(
      'Due Paid / Cleared',
      `${custName} cleared ₹${amount.toLocaleString('en-IN')} due`,
      'check-circle-2',
      'green',
      {
        type: 'DUE_PAID',
        amount: amount,
        extra: `Mob: ${custMobile || 'N/A'} • Remaining Due: ₹${remaining.toLocaleString('en-IN')}`
      }
    );
  };

  // Add Manual Credit Entry handler
  const handleAddManualCreditEntry = (
    name: string,
    mobile: string,
    addr: string,
    amount: number,
    note: string
  ) => {
    const todayStr = new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const targetName = name.trim().toLowerCase();
    const targetMob = mobile.trim();

    let newDue = amount;

    setCustomers(prevCustomers => {
      const existingIndex = prevCustomers.findIndex(
        c => c.mobile === targetMob && c.name.trim().toLowerCase() === targetName
      );

      if (existingIndex !== -1 && targetMob && targetName) {
        const updated = [...prevCustomers];
        const existing = updated[existingIndex];
        newDue = (existing.totalCreditDue || 0) + amount;
        updated[existingIndex] = {
          ...existing,
          name: name.trim() || existing.name,
          addr: addr.trim() || existing.addr,
          totalCreditDue: newDue,
        };
        return updated;
      } else {
        return [
          ...prevCustomers,
          {
            id: Date.now(),
            name: name.trim() || 'Credit Customer',
            mobile: mobile.trim() || 'N/A',
            addr: addr.trim() || '',
            totalSpent: 0,
            totalCreditDue: amount,
          },
        ];
      }
    });

    const newCreditRecord: CreditRecord = {
      id: Date.now(),
      customerName: name.trim(),
      customerMobile: mobile.trim(),
      date: todayStr,
      type: 'CREDIT_GIVEN',
      amount: amount,
      note: note.trim() || 'Manual Credit Entry',
      remainingBalance: newDue,
    };

    setCreditLogs(prev => [newCreditRecord, ...prev]);

    addActivity(
      'Credit Due Added',
      `${name} • ₹${amount.toLocaleString('en-IN')} credit added`,
      'credit-card',
      'amber',
      {
        type: 'DUE_PAID',
        amount: amount,
        extra: note || 'Credit Given'
      }
    );
  };

  // Inventory handlers
  const handleSaveProduct = (pData: Omit<Product, 'id'> & { id?: number }) => {
    if (pData.id) {
      setProducts(prev =>
        prev.map(p => (p.id === pData.id ? ({ ...pData, id: pData.id } as Product) : p))
      );
      addActivity(
        'Stock Updated',
        `${pData.internalStockName || pData.name} updated (Qty: ${pData.stock})`,
        'package',
        'blue',
        {
          type: 'STOCK_ADDED',
          amount: pData.sellingPrice,
          extra: `Qty: ${pData.stock} • CP: ₹${pData.costPrice || 0} • SP: ₹${pData.sellingPrice}`
        }
      );
    } else {
      const newP: Product = { ...pData, id: Date.now() };
      setProducts(prev => [newP, ...prev]);
      addActivity(
        'Stock Added',
        `${pData.internalStockName || pData.name} (Qty: ${pData.stock})`,
        'package-plus',
        'blue',
        {
          type: 'STOCK_ADDED',
          amount: pData.sellingPrice,
          extra: `Qty: ${pData.stock} • Cat: ${pData.category} • SP: ₹${pData.sellingPrice}`
        }
      );
    }
  };

  const handleUpdateStock = (id: number, delta: number) => {
    setProducts(prev =>
      prev.map(p => {
        if (p.id === id) {
          const newStock = Math.max(0, p.stock + delta);
          addActivity(
            'Stock Count Adjusted',
            `${p.internalStockName || p.name} (${delta > 0 ? `+${delta}` : delta} units → ${newStock})`,
            'package',
            'blue',
            {
              type: 'STOCK_ADDED',
              extra: `Current Stock: ${newStock}`
            }
          );
          return { ...p, stock: newStock };
        }
        return p;
      })
    );
  };

  const handleDeleteProduct = (id: number) => {
    const p = products.find(x => x.id === id);
    setProducts(prev => prev.filter(x => x.id !== id));
    if (p) {
      addActivity(
        'Product Deleted',
        `${p.internalStockName || p.name} removed from inventory`,
        'trash-2',
        'red',
        {
          type: 'DELETION',
          extra: `Category: ${p.category}`
        }
      );
    }
  };

  // Supplier handlers
  const handleAddSupplier = (sData: Omit<Supplier, 'id'>) => {
    const normalizedItems = (sData.items || []).map(item => {
      const qty = Number(item.qty) || 0;
      const unitPrice = Number(item.pricePerPiece) || 0;
      return {
        ...item,
        qty,
        pricePerPiece: unitPrice,
        total: (item.total && Number(item.total) > 0) ? Number(item.total) : (qty * unitPrice),
      };
    });

    const initialPayments: SupplierPaymentRecord[] = sData.paidAmt > 0 ? [
      {
        id: Date.now(),
        date: sData.date,
        amount: sData.paidAmt,
        note: sData.paidAmt >= sData.billAmt ? 'Full Payment on Purchase' : 'Initial Advance Paid',
      }
    ] : [];

    const newS: Supplier = { 
      ...sData,
      items: normalizedItems.length > 0 ? normalizedItems : sData.items,
      id: Date.now(),
      payments: initialPayments,
    };
    setSuppliers(prev => [newS, ...prev]);

    // Update internal stock & categories if items are entered
    if (sData.items && sData.items.length > 0) {
      // 1. Add missing categories
      sData.items.forEach(item => {
        const cat = item.category?.trim() || 'Others';
        if (cat && !categories.includes(cat)) {
          setCategories(prev => [...prev, cat]);
        }
      });

      // 2. Add or update products in stock (updating internal stock name & inventory name)
      setProducts(prevProducts => {
        let updated = [...prevProducts];

        sData.items!.forEach(item => {
          const invName = (item.inventoryName || item.productName || '').trim();
          const intName = (item.internalStockName || invName).trim();
          if (!invName && !intName) return;

          const finalInvName = invName || intName;
          const finalIntName = intName || invName;

          const itemCat = item.category?.trim() || 'Others';
          const itemQty = Number(item.qty) || 1;
          const cost = Number(item.pricePerPiece) || 0;
          const mrpVal = Number(item.mrp) || Math.round(cost * 1.4) || 0;
          const spVal = Number(item.sellingPrice) || Math.round(cost * 1.25) || 0;

          // Search for existing product by Inventory Name or Internal Stock Name
          const existingIdx = updated.findIndex(p => {
            const pName = (p.name || '').trim().toLowerCase();
            const pIntName = (p.internalStockName || '').trim().toLowerCase();
            const targetInv = finalInvName.toLowerCase();
            const targetInt = finalIntName.toLowerCase();
            return (
              pName === targetInv ||
              pName === targetInt ||
              (pIntName && (pIntName === targetInt || pIntName === targetInv))
            );
          });

          if (existingIdx !== -1) {
            const existing = updated[existingIdx];
            updated[existingIdx] = {
              ...existing,
              name: finalInvName || existing.name,
              internalStockName: finalIntName || existing.internalStockName || finalInvName,
              category: itemCat || existing.category,
              costPrice: cost > 0 ? cost : existing.costPrice,
              mrp: mrpVal > 0 ? mrpVal : existing.mrp,
              sellingPrice: spVal > 0 ? spVal : existing.sellingPrice,
              lastSupplier: sData.name,
              entryDate: sData.date || existing.entryDate,
              date: sData.date || existing.date,
              stock: Number(existing.stock || 0) + itemQty,
            };
          } else {
            const newProd: Product = {
              id: Date.now() + Math.floor(Math.random() * 1000),
              name: finalInvName,
              internalStockName: finalIntName,
              category: itemCat,
              costPrice: cost,
              mrp: mrpVal,
              sellingPrice: spVal,
              stock: itemQty,
              lastSupplier: sData.name,
              entryDate: sData.date,
              date: sData.date,
            };
            updated = [newProd, ...updated];
          }
        });

        return updated;
      });
    }

    addActivity(
      'Supplier Bill Added',
      `${sData.name} • Bill ₹${sData.billAmt.toLocaleString('en-IN')}`,
      'truck',
      'green',
      {
        type: 'SUPPLIER_BILL_ADDED',
        amount: sData.billAmt,
        extra: `${sData.items?.length || 1} items added • Paid: ₹${sData.paidAmt} • Due: ₹${Math.max(0, sData.billAmt - sData.paidAmt)}`
      }
    );
  };

  const handleSettleSupplier = (id: number, settleAmount: number, paymentDate?: string) => {
    let supplierName = '';
    setSuppliers(prev =>
      prev.map(s => {
        if (s.id === id) {
          supplierName = s.name;
          const newPaid = Math.min(s.billAmt, s.paidAmt + settleAmount);
          const pDate = paymentDate || s.date;
          const paymentRecord: SupplierPaymentRecord = {
            id: Date.now(),
            date: pDate,
            amount: settleAmount,
            note: newPaid >= s.billAmt ? 'Bill Fully Cleared' : 'Due Installment Paid',
          };
          const basePayments: SupplierPaymentRecord[] = s.payments && s.payments.length > 0 
            ? s.payments 
            : (s.paidAmt > 0 ? [{ id: s.id, date: s.date, amount: s.paidAmt, note: 'Initial Payment' }] : []);
          return {
            ...s,
            paidAmt: newPaid,
            lastPaymentDate: pDate,
            paymentDate: pDate,
            payments: [...basePayments, paymentRecord],
          };
        }
        return s;
      })
    );
    const dateText = paymentDate ? ` on ${paymentDate}` : '';
    addActivity(
      'Supplier Due Paid',
      `${supplierName || 'Supplier'} • ₹${settleAmount.toLocaleString('en-IN')} paid${dateText}`,
      'truck',
      'green',
      {
        type: 'SUPPLIER_PAID',
        amount: settleAmount,
        extra: `Settlement logged for ${supplierName || 'Supplier'}`
      }
    );
  };

  const handleDeleteSupplier = (id: number) => {
    setSuppliers(prev => prev.filter(x => x.id !== id));
    addActivity(
      'Supplier Bill Deleted',
      'Supplier invoice record removed',
      'trash-2',
      'red',
      { type: 'DELETION' }
    );
  };

  // Expense handlers
  const handleAddExpense = (eData: Omit<Expense, 'id'>) => {
    const newE: Expense = { ...eData, id: Date.now() };
    setExpenses(prev => [newE, ...prev]);
    addActivity(
      'Expense Added',
      `${eData.desc} • ₹${eData.amount.toLocaleString('en-IN')}`,
      'wallet',
      'red',
      {
        type: 'EXPENSE_ADDED',
        amount: eData.amount,
        extra: `Mode: ${eData.paymentMode || 'Cash'} • Category: ${eData.category || 'General'}`
      }
    );
  };

  const handleEditExpense = (updatedExpense: Expense) => {
    setExpenses(prev =>
      prev.map(e => (e.id === updatedExpense.id ? updatedExpense : e))
    );
    addActivity(
      'Expense Updated',
      `${updatedExpense.desc} • ₹${updatedExpense.amount.toLocaleString('en-IN')}`,
      'wallet',
      'blue',
      {
        type: 'EXPENSE_ADDED',
        amount: updatedExpense.amount,
        extra: `Mode: ${updatedExpense.paymentMode || 'Cash'}`
      }
    );
  };

  const handleDeleteExpense = (id: number) => {
    setExpenses(prev => prev.filter(x => x.id !== id));
    addActivity(
      'Expense Deleted',
      'Expense record removed',
      'trash-2',
      'red',
      { type: 'DELETION' }
    );
  };

  // Customer handler
  const handleEditCustomer = (id: number, name: string, mobile: string, addr: string) => {
    setCustomers(prev =>
      prev.map(c => (c.id === id ? { ...c, name, mobile, addr } : c))
    );
    addActivity(
      'Customer Profile Updated',
      name,
      'user',
      'blue',
      {
        type: 'OTHER',
        extra: `Mobile: ${mobile || 'N/A'}`
      }
    );
  };

  const handleDeleteCustomer = (id: number) => {
    setCustomers(prev => prev.filter(x => x.id !== id));
    addActivity(
      'Customer Removed',
      'Customer profile removed',
      'trash-2',
      'red',
      { type: 'DELETION' }
    );
  };

  // Sales Bill handler
  const handleEditBill = (updatedBill: Bill) => {
    setBills(prev =>
      prev.map(b => (b.id === updatedBill.id ? updatedBill : b))
    );
    addActivity(
      'Bill Modified',
      `Invoice ${updatedBill.invId} updated for ${updatedBill.customer.name} (₹${updatedBill.total.toLocaleString('en-IN')})`,
      'file-text',
      'amber',
      {
        type: 'BILL_MODIFIED',
        invId: updatedBill.invId,
        amount: updatedBill.total,
        extra: `${updatedBill.items.length} items • Balance: ₹${updatedBill.balance} • Paid: ₹${updatedBill.paidAmount}`
      }
    );
  };

  const handleDeleteBill = (id: number) => {
    const b = bills.find(x => x.id === id);
    setBills(prev => prev.filter(x => x.id !== id));
    if (b) {
      addActivity(
        'Bill Deleted',
        `Invoice ${b.invId} deleted (${b.customer.name})`,
        'trash-2',
        'red',
        {
          type: 'DELETION',
          invId: b.invId,
          amount: b.total,
          extra: `Total: ₹${b.total} • Customer: ${b.customer.name}`
        }
      );
    }
  };

  // Category handlers
  const handleAddCategory = (name: string) => {
    if (!categories.includes(name)) {
      setCategories(prev => [...prev, name]);
      addActivity(
        'Category Added',
        `New category "${name}" created`,
        'layers',
        'purple',
        {
          type: 'CATEGORY_ADDED',
          extra: `Category: ${name}`
        }
      );
    }
  };

  const handleEditCategory = (oldName: string, newName: string) => {
    setCategories(prev => prev.map(c => (c === oldName ? newName : c)));
    setProducts(prev =>
      prev.map(p => (p.category === oldName ? { ...p, category: newName } : p))
    );
    addActivity(
      'Category Updated',
      `Category renamed: ${oldName} → ${newName}`,
      'layers',
      'blue',
      {
        type: 'CATEGORY_ADDED',
        extra: `${oldName} → ${newName}`
      }
    );
  };

  const handleDeleteCategory = (name: string) => {
    setCategories(prev => prev.filter(c => c !== name));
    addActivity(
      'Category Deleted',
      `Category "${name}" removed`,
      'trash-2',
      'red',
      {
        type: 'DELETION',
        extra: `Category: ${name}`
      }
    );
  };

  // Render Login View if user is not authenticated
  if (!isAuthenticated) {
    return <LoginView onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  const handleRefreshData = async () => {
    setIsRefreshing(true);
    try {
      const [remoteProducts, remoteBills, remoteSuppliers, remoteExpenses, remoteCustomers, remoteCategories, remoteCreditLogs, remoteActivities, remoteNextInv] = await Promise.all([
        fetchCollectionState<Product[]>('products', products),
        fetchCollectionState<Bill[]>('bills', bills),
        fetchCollectionState<Supplier[]>('suppliers', suppliers),
        fetchCollectionState<Expense[]>('expenses', expenses),
        fetchCollectionState<Customer[]>('customers', customers),
        fetchCollectionState<string[]>('categories', categories),
        fetchCollectionState<CreditRecord[]>('creditLogs', creditLogs),
        fetchCollectionState<ActivityLogItem[]>('activities', activities),
        fetchCollectionState<number>('nextInvNum', nextInvNum),
      ]);

      if (remoteProducts) {
        isRemoteUpdateRef.current['products'] = true;
        setProducts(remoteProducts);
      }
      if (remoteBills) {
        isRemoteUpdateRef.current['bills'] = true;
        setBills(remoteBills);
      }
      if (remoteSuppliers) {
        isRemoteUpdateRef.current['suppliers'] = true;
        setSuppliers(remoteSuppliers);
      }
      if (remoteExpenses) {
        isRemoteUpdateRef.current['expenses'] = true;
        setExpenses(remoteExpenses);
      }
      if (remoteCustomers) {
        isRemoteUpdateRef.current['customers'] = true;
        setCustomers(remoteCustomers);
      }
      if (remoteCategories) {
        isRemoteUpdateRef.current['categories'] = true;
        setCategories(remoteCategories);
      }
      if (remoteCreditLogs) {
        isRemoteUpdateRef.current['creditLogs'] = true;
        setCreditLogs(remoteCreditLogs);
      }
      if (remoteActivities) {
        isRemoteUpdateRef.current['activities'] = true;
        setActivities(remoteActivities);
      }
      if (remoteNextInv) {
        const resolvedNextInv = resolveNextInvoiceNumber(remoteNextInv);
        isRemoteUpdateRef.current['nextInvNum'] = true;
        setNextInvNum(resolvedNextInv);
      }
    } catch (err) {
      console.warn('Manual refresh synced local data:', err);
    } finally {
      setTimeout(() => setIsRefreshing(false), 500);
    }
  };

  const todaySalesTotal = bills
    .filter(b => isDateToday(b.date))
    .reduce((sum, b) => sum + b.total, 0);

  const activeCreditDuesCount = customers.filter(c => (c.totalCreditDue || 0) > 0).length;
  const lowStockCount = products.filter(p => p.stock < 3).length;

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      {/* Responsive Sidebar Nav */}
      <SidebarNav
        currentSection={currentSection}
        onSelectSection={sec => setCurrentSection(sec)}
        isOpen={isSidebarOpen}
        onCloseMobile={() => setIsSidebarOpen(false)}
        creditDueCount={activeCreditDuesCount}
        lowStockCount={lowStockCount}
      />

      {/* Main Content Interface */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header Bar */}
        <Header
          currentSection={currentSection}
          onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
          onQuickNewBill={() => setCurrentSection('billing')}
          onRefreshData={handleRefreshData}
          isRefreshing={isRefreshing}
          todaySalesTotal={todaySalesTotal}
          nextInvNum={nextInvNum}
          onLogout={handleLogout}
        />

        {/* Scrollable View Panel Container */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-2 sm:p-4 lg:p-6 custom-scroll bg-[radial-gradient(circle_at_top_left,_rgba(11,94,215,0.06),_transparent_40%)]">
          {currentSection === 'billing' && (
            <BillingView
              products={products}
              customers={customers}
              bills={bills}
              nextInvNum={nextInvNum}
              onCompleteSale={handleCompleteSale}
              onAddActivity={addActivity}
            />
          )}

          {currentSection === 'dashboard' && (
            <DashboardView
              bills={bills}
              products={products}
              suppliers={suppliers}
              expenses={expenses}
              activities={activities}
              customers={customers}
              onNavigate={sec => setCurrentSection(sec)}
            />
          )}

          {currentSection === 'credit' && (
            <CreditLogView
              customers={customers}
              creditLogs={creditLogs}
              onCollectPayment={handleCollectCreditPayment}
              onAddManualCreditEntry={handleAddManualCreditEntry}
              onDeleteCreditLog={id => setCreditLogs(prev => prev.filter(x => x.id !== id))}
            />
          )}

          {currentSection === 'internal-stock' && (
            <InternalStockView
              products={products}
              categories={categories}
              suppliers={suppliers}
              onNavigateToSuppliers={() => setCurrentSection('suppliers')}
              onAddSupplier={handleAddSupplier}
              onSaveProduct={handleSaveProduct}
              onUpdateProduct={handleSaveProduct}
              onDeleteProduct={handleDeleteProduct}
            />
          )}

          {currentSection === 'inventory' && (
            <InventoryView
              products={products}
              categories={categories}
              onSaveProduct={handleSaveProduct}
              onUpdateStock={handleUpdateStock}
              onDeleteProduct={handleDeleteProduct}
            />
          )}

          {currentSection === 'suppliers' && (
            <SuppliersView
              suppliers={suppliers}
              categories={categories}
              products={products}
              onAddSupplier={handleAddSupplier}
              onSettleSupplier={handleSettleSupplier}
              onDeleteSupplier={handleDeleteSupplier}
            />
          )}

          {currentSection === 'expenses' && (
            <ExpensesView
              expenses={expenses}
              onAddExpense={handleAddExpense}
              onEditExpense={handleEditExpense}
              onDeleteExpense={handleDeleteExpense}
            />
          )}

          {currentSection === 'customers' && (
            <CustomersView
              customers={customers}
              bills={bills}
              creditLogs={creditLogs}
              onEditCustomer={handleEditCustomer}
              onDeleteCustomer={handleDeleteCustomer}
              onNavigateToCredit={() => setCurrentSection('credit')}
            />
          )}

          {currentSection === 'history' && (
            <SalesLogView
              bills={bills}
              onDeleteBill={handleDeleteBill}
              onEditBill={handleEditBill}
            />
          )}

          {currentSection === 'categories' && (
            <CategoriesView
              categories={categories}
              onAddCategory={handleAddCategory}
              onEditCategory={handleEditCategory}
              onDeleteCategory={handleDeleteCategory}
            />
          )}

          {currentSection === 'reports' && (
            <ReportsView
              bills={bills}
              expenses={expenses}
              suppliers={suppliers}
              creditLogs={creditLogs}
              customers={customers}
            />
          )}

          {currentSection === 'activity-log' && (
            <ActivityLogView
              activities={activities}
              onClearLogs={() => {
                const cleared: ActivityLogItem[] = [];
                setActivities(cleared);
                lastSentDataRef.current['activities'] = cleared;
                void saveCollectionState('activities', cleared);
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
