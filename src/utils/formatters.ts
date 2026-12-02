import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const CURRENCY_SYMBOLS: Record<string, string> = {
  LKR: 'Rs. ',
  USD: '$',
  EUR: '€',
  GBP: '£',
  AUD: 'A$',
  CAD: 'C$',
  INR: '₹',
  SGD: 'S$',
  JPY: '¥',
};

export function formatCurrency(amount: number, currency: string = 'LKR', showDecimals: boolean = true): string {
  const symbol = CURRENCY_SYMBOLS[currency] || `${currency} `;
  const absAmount = Math.abs(amount);
  
  const formattedNumber = absAmount.toLocaleString('en-US', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  });

  return `${amount < 0 ? '-' : ''}${symbol}${formattedNumber}`;
}

export function formatCompactCurrency(amount: number, currency: string = 'LKR'): string {
  const symbol = CURRENCY_SYMBOLS[currency] || `${currency} `;
  const absAmount = Math.abs(amount);
  
  if (absAmount >= 1_000_000) {
    return `${amount < 0 ? '-' : ''}${symbol}${(absAmount / 1_000_000).toFixed(1)}M`;
  }
  if (absAmount >= 1_000) {
    return `${amount < 0 ? '-' : ''}${symbol}${(absAmount / 1_000).toFixed(1)}k`;
  }
  return `${amount < 0 ? '-' : ''}${symbol}${absAmount.toLocaleString('en-US')}`;
}

export function formatDate(dateString: string): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return dateString;
  
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) {
    return 'Today';
  }
  if (date.toDateString() === yesterday.toDateString()) {
    return 'Yesterday';
  }

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
  });
}

export function formatMonthYear(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}
