export type TransactionType = 'income' | 'expense';
export type AccountType = 'Cash' | 'Bank' | 'E-Wallet';

export interface Account {
  id?: string;
  userId: string;
  name: string;
  type: AccountType;
  balance: number;
  currency: string;
  plaidAccessToken?: string;
  plaidItemId?: string;
  createdAt: string;
}

export interface Category {
  id?: string;
  userId: string;
  name: string;
  type: TransactionType;
  isCustom: boolean;
  color?: string;
}

export const NEON_COLORS = [
  { name: 'Cyan', class: 'neon-cyan', hex: '#00f3ff' },
  { name: 'Pink', class: 'neon-pink', hex: '#ff00ff' },
  { name: 'Purple', class: 'neon-purple', hex: '#9d00ff' },
  { name: 'Green', class: 'neon-green', hex: '#39ff14' },
  { name: 'Orange', class: 'neon-orange', hex: '#ffae00' },
  { name: 'Blue', class: 'neon-blue', hex: '#0070ff' },
  { name: 'Red', class: 'neon-red', hex: '#ff0055' },
];

export interface Transaction {
  id?: string;
  userId: string;
  accountId: string;
  amount: number;
  currency: string;
  type: TransactionType;
  category: string;
  date: string;
  note?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Budget {
  id?: string;
  userId: string;
  category: string;
  limit: number;
  month: string; // YYYY-MM
}

export interface Bill {
  id?: string;
  userId: string;
  name: string;
  amount: number;
  currency: string;
  dueDate: string;
  category: string;
  isPaid: boolean;
  frequency: 'monthly' | 'weekly' | 'yearly' | 'once';
}

export interface Notification {
  id?: string;
  userId: string;
  title: string;
  message: string;
  type: 'budget' | 'bill' | 'summary' | 'system';
  isRead: boolean;
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  currency: string;
  createdAt: string;
}

export const PREDEFINED_CATEGORIES = {
  expense: [
    'Food',
    'Rent',
    'Transport',
    'Bills',
    'Entertainment',
    'Shopping',
    'Health',
    'Education',
    'Other',
  ],
  income: ['Salary', 'Freelance', 'Investment', 'Gift', 'Other'],
};

export const CURRENCIES = [
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'PHP', symbol: '₱', name: 'Philippine Peso' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen' },
];
