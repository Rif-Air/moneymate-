import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  User,
  Trash2,
  ArrowRight,
  PieChart,
} from 'lucide-react';
import { useFinance, ScreenType } from '../../context/FinanceContext';
import { AIMessage } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';

interface RichAIMessage extends AIMessage {
  actionScreen?: ScreenType;
  actionLabel?: string;
}

export const AIAssistantScreen: React.FC = () => {
  const {
    user,
    activeUserId,
    totalBalance,
    totalIncome,
    totalExpenses,
    monthlyIncome,
    monthlyExpenses,
    monthlySavings,
    monthlySavingsRate,
    transactions,
    categories,
    accounts,
    budgets,
    goals,
    recurring,
    setCurrentScreen,
  } = useFinance();

  const chatStorageKey = `mm_ai_chat_${activeUserId || 'local'}`;
  const hasTransactions = transactions.length > 0;

  // Dynamic category breakdown across all expenses
  const categoryStats = useMemo(() => {
    const expenseTxs = transactions.filter(t => t.type === 'expense');
    if (expenseTxs.length === 0) return [];

    const map = new Map<string, number>();
    expenseTxs.forEach(t => {
      map.set(t.category, (map.get(t.category) || 0) + t.amount);
    });
    const totalExp = Array.from(map.values()).reduce((sum, v) => sum + v, 0) || 1;

    return Array.from(map.entries())
      .map(([catName, amount]) => {
        const cat = categories.find(c => c.name === catName);
        return {
          name: catName,
          amount,
          percentage: Number(((amount / totalExp) * 100).toFixed(1)),
          color: cat?.color || '#0F6B4F',
        };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [transactions, categories]);

  const topCategory = categoryStats[0];

  const welcomeMessage: RichAIMessage = useMemo(
    () => ({
      id: 'msg_welcome',
      sender: 'assistant',
      text: hasTransactions
        ? `Hello ${user.name.split(' ')[0]}! I am connected to all your live MoneyMate records (${accounts.length} accounts, ${transactions.length} transactions, ${budgets.length} budgets, ${goals.length} goals, ${recurring.length} recurring items). Ask me anything in English, සිංහල, or Singlish!`
        : `Hello ${user.name.split(' ')[0]}! I am your MoneyMate AI Financial Advisor. Your account currently has 0 transactions and ${accounts.length} accounts. Ask me for help getting started, or add accounts/transactions and ask anything about your finances!`,
      timestamp: 'Ready',
    }),
    [user.name, hasTransactions, accounts.length, transactions.length, budgets.length, goals.length, recurring.length]
  );

  const [messages, setMessages] = useState<RichAIMessage[]>(() => {
    const saved = localStorage.getItem(chatStorageKey);
    return saved ? JSON.parse(saved) : [welcomeMessage];
  });

  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem(chatStorageKey, JSON.stringify(messages));
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, chatStorageKey]);

  const suggestedQuestions = hasTransactions
    ? [
        'Give me a full summary',
        'Where am I spending the most?',
        'How are my budgets?',
        'How are my savings goals?',
        'What are my recurring bills?',
        'Compare this month with last month',
        'මේ මාසේ මගේ වියදම් කොහොමද?',
      ]
    : [
        'How much money do I have?',
        'Give me a full summary',
        'How do I add an expense?',
        'How does Phone & Laptop sync work?',
      ];

  // Comprehensive Multi-Domain Financial Query Processor
  const generateResponse = (query: string): Omit<RichAIMessage, 'id' | 'timestamp'> => {
    const q = query.trim();
    const lower = q.toLowerCase();
    const cur = user.currency;

    // 1. App Help / Sync / Backup / Update Guidance
    if (
      lower.includes('how to') ||
      lower.includes('how do i') ||
      lower.includes('kohomada') ||
      lower.includes('sync') ||
      lower.includes('backup') ||
      lower.includes('update') ||
      lower.includes('apk')
    ) {
      if (lower.includes('sync') || lower.includes('phone') || lower.includes('laptop')) {
        return {
          sender: 'assistant',
          text: `Your Phone and Laptop sync automatically whenever you sign in with the same email (${user.email}). Even when you are offline, MoneyMate saves changes locally and syncs them automatically as soon as internet returns.`,
          actionScreen: 'settings',
          actionLabel: 'Open Sync Settings',
        };
      }
      if (lower.includes('backup') || lower.includes('export') || lower.includes('restore')) {
        return {
          sender: 'assistant',
          text: `You can export a complete JSON backup or restore one anytime from Settings → Data Backup & Portability.`,
          actionScreen: 'settings',
          actionLabel: 'Go to Settings',
        };
      }
      if (lower.includes('update') || lower.includes('apk') || lower.includes('version')) {
        return {
          sender: 'assistant',
          text: `To check for updates or download the latest Android APK, open your Profile screen and look under "Version Update".`,
          actionScreen: 'profile',
          actionLabel: 'Go to Profile & Updates',
        };
      }
      return {
        sender: 'assistant',
        text: `To get started: first create an account under Accounts, then tap the "+" or "New Transaction" button to record Income, Expenses, or Transfers. Every chart, budget, report, and AI insight updates automatically from your real data!`,
        actionScreen: accounts.length === 0 ? 'accounts' : 'dashboard',
        actionLabel: accounts.length === 0 ? 'Create Account' : 'Go to Dashboard',
      };
    }

    // 2. Full Summary / Everything / All Details
    if (
      lower.includes('summary') ||
      lower.includes('overview') ||
      lower.includes('report') ||
      lower.includes('everything') ||
      lower.includes('okkoma') ||
      lower.includes('wisthara') ||
      q.includes('සාරාංශ') ||
      q.includes('ඔක්කොම')
    ) {
      return {
        sender: 'assistant',
        text: `Here is your complete MoneyMate financial overview:\n• Total Balance: ${formatCurrency(totalBalance, cur)} across ${accounts.length} account(s)\n• Total Income: ${formatCurrency(totalIncome, cur)}\n• Total Expenses: ${formatCurrency(totalExpenses, cur)}\n• This Month Net Savings: ${formatCurrency(monthlySavings, cur)} (${monthlySavingsRate}% rate)\n• Top Expense Category: ${topCategory ? `${topCategory.name} (${formatCurrency(topCategory.amount, cur)})` : 'None yet'}\n• Active Budgets: ${budgets.length} | Savings Goals: ${goals.length} | Recurring Items: ${recurring.length}`,
        metrics: [
          { label: 'Net Balance', value: formatCurrency(totalBalance, cur) },
          { label: 'Total Income', value: formatCurrency(totalIncome, cur) },
          { label: 'Total Expenses', value: formatCurrency(totalExpenses, cur) },
          { label: 'Monthly Savings', value: `${formatCurrency(monthlySavings, cur)} (${monthlySavingsRate}%)` },
        ],
        categoryData: categoryStats.slice(0, 4),
        actionScreen: 'reports',
        actionLabel: 'View Full Financial Report',
      };
    }

    // 3. Budgets Query
    if (lower.includes('budget') || q.includes('බජට්')) {
      if (budgets.length === 0) {
        return {
          sender: 'assistant',
          text: `You have not created any budgets yet. Create category budgets (e.g. Food & Dining, Transport) to track spending limits and get alerts automatically.`,
          actionScreen: 'budgets',
          actionLabel: 'Create First Budget',
        };
      }

      const budgetMetrics = budgets.map(b => {
        const spent = transactions
          .filter(t => t.type === 'expense' && t.category === b.category)
          .reduce((s, t) => s + t.amount, 0);
        const pct = Math.round((spent / b.amount) * 100);
        return {
          label: `${b.category} (${pct}%)`,
          value: `${formatCurrency(spent, cur)} / ${formatCurrency(b.amount, cur)}`,
          change: spent > b.amount ? 'Exceeded!' : `${formatCurrency(b.amount - spent, cur)} left`,
        };
      });

      const overBudgetCount = budgetMetrics.filter(m => m.change === 'Exceeded!').length;
      return {
        sender: 'assistant',
        text: `You have ${budgets.length} active budget(s). ${
          overBudgetCount > 0 ? `⚠️ ${overBudgetCount} budget(s) have exceeded their limit.` : 'All budgets are currently within limits! ✅'
        }`,
        metrics: budgetMetrics,
        actionScreen: 'budgets',
        actionLabel: 'Manage Budgets',
      };
    }

    // 4. Savings Goals Query
    if (lower.includes('goal') || lower.includes('target') || q.includes('ඉලක්ක')) {
      if (goals.length === 0) {
        return {
          sender: 'assistant',
          text: `You haven't set any savings goals yet. Add a target like an Emergency Fund or Laptop to track your progress visually.`,
          actionScreen: 'goals',
          actionLabel: 'Create Savings Goal',
        };
      }

      const goalMetrics = goals.map(g => {
        const pct = Math.min(100, Math.round((g.current_amount / g.target_amount) * 100));
        const remaining = Math.max(0, g.target_amount - g.current_amount);
        return {
          label: `${g.name} (${pct}%)`,
          value: `${formatCurrency(g.current_amount, cur)} / ${formatCurrency(g.target_amount, cur)}`,
          change: remaining === 0 ? 'Completed! 🎯' : `${formatCurrency(remaining, cur)} needed`,
        };
      });

      return {
        sender: 'assistant',
        text: `You are tracking ${goals.length} savings goal(s). Here is your exact real-time progress:`,
        metrics: goalMetrics,
        actionScreen: 'goals',
        actionLabel: 'View Savings Goals',
      };
    }

    // 5. Recurring Bills / Subscriptions Query
    if (
      lower.includes('recurring') ||
      lower.includes('subscription') ||
      lower.includes('bill') ||
      lower.includes('bil') ||
      q.includes('බිල්') ||
      q.includes('මාසික')
    ) {
      if (recurring.length === 0) {
        return {
          sender: 'assistant',
          text: `You have no recurring transactions or subscriptions scheduled yet.`,
          actionScreen: 'recurring',
          actionLabel: 'Add Recurring Item',
        };
      }

      const activeRec = recurring.filter(r => r.active);
      const totalRecExpense = activeRec
        .filter(r => r.type === 'expense')
        .reduce((s, r) => s + r.amount, 0);

      return {
        sender: 'assistant',
        text: `You have ${activeRec.length} active recurring item(s) (${recurring.length} total), with scheduled recurring outflows of ${formatCurrency(totalRecExpense, cur)}.`,
        metrics: recurring.map(r => ({
          label: `${r.name || r.category} (${r.frequency})`,
          value: `${r.type === 'income' ? '+' : '-'}${formatCurrency(r.amount, cur)}`,
          change: r.active ? 'Active' : 'Paused',
        })),
        actionScreen: 'recurring',
        actionLabel: 'Manage Recurring Bills',
      };
    }

    // 6. Transfers Query
    if (lower.includes('transfer') || q.includes('හුවමාරු')) {
      const transfers = transactions.filter(t => t.type === 'transfer');
      if (transfers.length === 0) {
        return {
          sender: 'assistant',
          text: `You have no account transfers recorded yet.`,
          actionScreen: 'accounts',
          actionLabel: 'Open Accounts',
        };
      }
      const totalMoved = transfers.reduce((s, t) => s + t.amount, 0);
      return {
        sender: 'assistant',
        text: `You have made ${transfers.length} internal transfer(s) totaling ${formatCurrency(totalMoved, cur)}. Internal transfers move balances between accounts without inflating your income or expenses.`,
        metrics: transfers.slice(0, 4).map(t => ({
          label: `${formatDate(t.date)} • ${t.description}`,
          value: formatCurrency(t.amount, cur),
        })),
        actionScreen: 'transactions',
        actionLabel: 'View Transfer History',
      };
    }

    // 7. Today / Yesterday Query
    if (lower.includes('today') || lower.includes('ada') || q.includes('අද') || lower.includes('yesterday') || lower.includes('iye') || q.includes('ඊයේ')) {
      const targetDate = new Date();
      const isYesterday = lower.includes('yesterday') || lower.includes('iye') || q.includes('ඊයේ');
      if (isYesterday) targetDate.setDate(targetDate.getDate() - 1);
      const dateStr = targetDate.toISOString().split('T')[0];

      const dayTxs = transactions.filter(t => t.date === dateStr);
      const dayExp = dayTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      const dayInc = dayTxs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const label = isYesterday ? 'Yesterday' : 'Today';

      return {
        sender: 'assistant',
        text:
          dayTxs.length === 0
            ? `No transactions were recorded ${label.toLowerCase()} (${dateStr}).`
            : `${label} (${dateStr}), you recorded ${dayTxs.length} transaction(s): ${formatCurrency(dayInc, cur)} income and ${formatCurrency(dayExp, cur)} expenses.`,
        metrics: [
          { label: `${label} Income`, value: formatCurrency(dayInc, cur) },
          { label: `${label} Expenses`, value: formatCurrency(dayExp, cur) },
          ...dayTxs.slice(0, 4).map(t => ({
            label: `${t.description} (${t.category})`,
            value: `${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount, cur)}`,
          })),
        ],
      };
    }

    // 8. Recent Transactions Query
    if (lower.includes('recent') || lower.includes('latest') || lower.includes('anthima') || q.includes('මෑත')) {
      if (!hasTransactions) {
        return {
          sender: 'assistant',
          text: `You haven't recorded any transactions yet.`,
          actionScreen: 'transactions',
          actionLabel: 'Open Transactions',
        };
      }
      return {
        sender: 'assistant',
        text: `Here are your ${Math.min(5, transactions.length)} most recent transactions:`,
        metrics: transactions.slice(0, 5).map(t => ({
          label: `${t.description} (${formatDate(t.date)})`,
          value: `${t.type === 'income' ? '+' : t.type === 'expense' ? '-' : ''}${formatCurrency(t.amount, cur)}`,
          change: t.category,
        })),
        actionScreen: 'transactions',
        actionLabel: 'See All Transactions',
      };
    }

    // 9. Compare This Month vs Last Month (Real calculation)
    if (lower.includes('compare') || lower.includes('last month') || lower.includes('giya mase') || q.includes('ගිය මාස')) {
      const now = new Date();
      const thisPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const lastDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastPrefix = `${lastDate.getFullYear()}-${String(lastDate.getMonth() + 1).padStart(2, '0')}`;

      const lastInc = transactions.filter(t => t.date.startsWith(lastPrefix) && t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const lastExp = transactions.filter(t => t.date.startsWith(lastPrefix) && t.type === 'expense').reduce((s, t) => s + t.amount, 0);

      if (lastInc === 0 && lastExp === 0 && monthlyIncome === 0 && monthlyExpenses === 0) {
        return {
          sender: 'assistant',
          text: `You don't have transactions in both this month (${thisPrefix}) and last month (${lastPrefix}) yet to compare.`,
        };
      }

      const expDiff = monthlyExpenses - lastExp;
      return {
        sender: 'assistant',
        text: `Month-over-Month Comparison:\n• This Month (${thisPrefix}): Income ${formatCurrency(monthlyIncome, cur)}, Expenses ${formatCurrency(monthlyExpenses, cur)}\n• Last Month (${lastPrefix}): Income ${formatCurrency(lastInc, cur)}, Expenses ${formatCurrency(lastExp, cur)}\n• Expense Difference: ${expDiff >= 0 ? '+' : '-'}${formatCurrency(Math.abs(expDiff), cur)}`,
        referencedChart: 'income_expense',
        metrics: [
          { label: `This Month (${thisPrefix})`, value: formatCurrency(monthlyExpenses, cur), change: `Inc: ${formatCurrency(monthlyIncome, cur)}` },
          { label: `Last Month (${lastPrefix})`, value: formatCurrency(lastExp, cur), change: `Inc: ${formatCurrency(lastInc, cur)}` },
        ],
      };
    }

    // 10. Sinhala Expense Summary
    if (q.includes('වියදම්') || q.includes('මාසේ') || lower.includes('viyadam') || lower.includes('wiyadam')) {
      if (!hasTransactions) {
        return {
          sender: 'assistant',
          text: `ඔබ තවමත් කිසිදු වියදමක් record කර නැත. වියදමක් Add කළ පසු මම සම්පූර්ණ විස්තරය දෙන්නම්!`,
        };
      }
      return {
        sender: 'assistant',
        text: `ඔයාගේ මේ මාසේ වියදම ${formatCurrency(monthlyExpenses, cur)} (මුළු වියදම්: ${formatCurrency(totalExpenses, cur)}). ${
          topCategory ? `වැඩිම වියදම ${topCategory.name} (${formatCurrency(topCategory.amount, cur)}) වලට ගිහින් තියෙනවා.` : ''
        } ඔයාගේ මේ මාසේ ඉතිරිය ${formatCurrency(monthlySavings, cur)} (${monthlySavingsRate}%).`,
        referencedChart: 'category_breakdown',
        categoryData: categoryStats.slice(0, 4),
        metrics: [
          { label: 'මේ මාසේ වියදම', value: formatCurrency(monthlyExpenses, cur) },
          { label: 'මේ මාසේ ආදායම', value: formatCurrency(monthlyIncome, cur) },
          { label: 'ඉතිරිය', value: formatCurrency(monthlySavings, cur) },
        ],
      };
    }

    // 11. Accounts & Balance Query
    if (
      lower.includes('account') ||
      lower.includes('wallet') ||
      lower.includes('bank') ||
      lower.includes('balance') ||
      lower.includes('how much money') ||
      lower.includes('keeyak') ||
      q.includes('ගිණුම්') ||
      q.includes('ශේෂය')
    ) {
      if (accounts.length === 0) {
        return {
          sender: 'assistant',
          text: `You haven't added any accounts yet, so your total balance is ${formatCurrency(0, cur)}. Create your first bank, savings, or cash account to start tracking!`,
          actionScreen: 'accounts',
          actionLabel: 'Add First Account',
        };
      }
      return {
        sender: 'assistant',
        text: `You currently have ${formatCurrency(totalBalance, cur)} stored across ${accounts.length} account(s):`,
        metrics: accounts.map(a => ({
          label: `${a.name} (${a.type})`,
          value: formatCurrency(a.balance, a.currency),
        })),
        actionScreen: 'accounts',
        actionLabel: 'Manage Accounts',
      };
    }

    // 12. Specific Category / Merchant / Description Search (Dynamic lookup across ALL transactions!)
    const matchedCat = categories.find(
      c =>
        lower.includes(c.name.toLowerCase()) ||
        c.name
          .toLowerCase()
          .split(/[\s&]+/)
          .some(word => word.length > 2 && lower.includes(word))
    );

    // Also search individual words in query against transaction descriptions & categories
    const stopWords = new Set(['how', 'much', 'did', 'spend', 'spent', 'what', 'show', 'give', 'tell', 'about', 'total', 'this', 'month', 'many', 'the', 'for', 'and', 'with', 'keeyak', 'giyada', 'mage']);
    const queryKeywords = lower
      .replace(/[^\p{L}\p{N}\s]/gu, '')
      .split(/\s+/)
      .filter(w => w.length >= 3 && !stopWords.has(w));

    const matchedTxs = transactions.filter(t => {
      if (matchedCat && t.category === matchedCat.name) return true;
      const desc = `${t.description} ${t.category} ${t.notes || ''} ${t.payment_method}`.toLowerCase();
      return queryKeywords.some(kw => desc.includes(kw));
    });

    if (
      (matchedCat || (queryKeywords.length > 0 && matchedTxs.length > 0)) &&
      !lower.includes('most') &&
      !lower.includes('where') &&
      !lower.includes('biggest') &&
      !lower.includes('save')
    ) {
      const targetLabel = matchedCat ? matchedCat.name : `"${queryKeywords[0]}"`;
      const sumExp = matchedTxs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      const sumInc = matchedTxs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);

      if (matchedTxs.length === 0) {
        return {
          sender: 'assistant',
          text: `You have 0 transactions recorded under ${targetLabel} so far.`,
        };
      }

      return {
        sender: 'assistant',
        text: `Found ${matchedTxs.length} transaction(s) matching ${targetLabel}: ${
          sumExp > 0 ? `${formatCurrency(sumExp, cur)} in expenses` : ''
        }${sumExp > 0 && sumInc > 0 ? ' and ' : ''}${sumInc > 0 ? `${formatCurrency(sumInc, cur)} in income` : ''}.`,
        metrics: matchedTxs.slice(0, 5).map(t => ({
          label: `${t.description} (${formatDate(t.date)})`,
          value: `${t.type === 'income' ? '+' : '-'}${formatCurrency(t.amount, cur)}`,
          change: t.category,
        })),
        actionScreen: 'transactions',
        actionLabel: 'View in Transaction History',
      };
    }

    // 13. Highest / Biggest / Where am I spending the most?
    if (lower.includes('where') || lower.includes('most') || lower.includes('biggest') || lower.includes('largest') || lower.includes('highest') || lower.includes('loku')) {
      const expenses = transactions.filter(t => t.type === 'expense');
      if (expenses.length === 0 || !topCategory) {
        return {
          sender: 'assistant',
          text: `You have no recorded expenses yet, so there is no top spending category.`,
        };
      }
      const biggestTx = [...expenses].sort((a, b) => b.amount - a.amount)[0];
      return {
        sender: 'assistant',
        text: `${topCategory.name} is your highest spending category (${formatCurrency(topCategory.amount, cur)} — ${topCategory.percentage}% of expenses). Your single largest expense was "${biggestTx.description}" for ${formatCurrency(biggestTx.amount, cur)} on ${formatDate(biggestTx.date)}.`,
        referencedChart: 'category_breakdown',
        categoryData: categoryStats.slice(0, 4),
        metrics: [
          { label: 'Top Category', value: topCategory.name },
          { label: 'Largest Single Expense', value: `${biggestTx.description} (${formatCurrency(biggestTx.amount, cur)})` },
        ],
      };
    }

    // 14. Income Query
    if (lower.includes('income') || lower.includes('earn') || lower.includes('adayam') || q.includes('ආදාය')) {
      return {
        sender: 'assistant',
        text: `Your total recorded income is ${formatCurrency(totalIncome, cur)} (${formatCurrency(monthlyIncome, cur)} this month) across ${transactions.filter(t => t.type === 'income').length} deposit(s).`,
        metrics: [
          { label: 'Total Income', value: formatCurrency(totalIncome, cur) },
          { label: 'This Month Income', value: formatCurrency(monthlyIncome, cur) },
        ],
        actionScreen: 'income',
        actionLabel: 'Open Income Page',
      };
    }

    // 15. General Spend / Expense Query
    if (lower.includes('spend') || lower.includes('spent') || lower.includes('expense')) {
      return {
        sender: 'assistant',
        text: `You have spent ${formatCurrency(monthlyExpenses, cur)} this month (${formatCurrency(totalExpenses, cur)} total across ${transactions.filter(t => t.type === 'expense').length} expense(s)).`,
        referencedChart: 'spending_trend',
        categoryData: categoryStats.slice(0, 4),
        metrics: [
          { label: 'This Month Expenses', value: formatCurrency(monthlyExpenses, cur) },
          { label: 'Total All-Time Expenses', value: formatCurrency(totalExpenses, cur) },
          { label: 'Net Savings', value: formatCurrency(monthlySavings, cur) },
        ],
      };
    }

    // 16. Savings Query
    if (lower.includes('save') || lower.includes('saved') || lower.includes('saving') || lower.includes('ithiri') || q.includes('ඉතිරි')) {
      return {
        sender: 'assistant',
        text: `This month you saved ${formatCurrency(monthlySavings, cur)} out of ${formatCurrency(monthlyIncome, cur)} earned (${monthlySavingsRate}% savings rate). Total balance across accounts is ${formatCurrency(totalBalance, cur)}.`,
        referencedChart: 'savings_progress',
        metrics: [
          { label: 'Monthly Savings', value: formatCurrency(monthlySavings, cur) },
          { label: 'Savings Rate', value: `${monthlySavingsRate}%` },
          { label: 'Total Balance', value: formatCurrency(totalBalance, cur) },
        ],
      };
    }

    // 17. Intelligent Catch-All Full Live Snapshot
    return {
      sender: 'assistant',
      text: `Here is your live MoneyMate snapshot:\n• Balance: ${formatCurrency(totalBalance, cur)} (${accounts.length} accounts)\n• Income: ${formatCurrency(totalIncome, cur)} | Expenses: ${formatCurrency(totalExpenses, cur)}\n• Budgets: ${budgets.length} | Goals: ${goals.length} | Recurring: ${recurring.length}\n\nYou can ask me about any category (e.g. "Food"), specific transaction, "budgets", "goals", "recurring bills", "recent transactions", or "full summary"!`,
      metrics: [
        { label: 'Total Balance', value: formatCurrency(totalBalance, cur) },
        { label: 'Total Income', value: formatCurrency(totalIncome, cur) },
        { label: 'Total Expenses', value: formatCurrency(totalExpenses, cur) },
        { label: 'Net Savings', value: formatCurrency(monthlySavings, cur) },
      ],
    };
  };

  const handleSend = (textToSend?: string) => {
    const q = textToSend || input;
    if (!q.trim()) return;

    const userMsg: RichAIMessage = {
      id: `msg_${Date.now()}`,
      sender: 'user',
      text: q.trim(),
      timestamp: 'Just now',
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    setTimeout(() => {
      const response = generateResponse(q);
      const aiMsg: RichAIMessage = {
        ...response,
        id: `msg_ai_${Date.now()}`,
        timestamp: 'Just now',
      };
      setMessages(prev => [...prev, aiMsg]);
      setIsTyping(false);
    }, 450);
  };

  const handleClearChat = () => {
    setMessages([welcomeMessage]);
    localStorage.removeItem(chatStorageKey);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] max-w-4xl mx-auto pb-16 lg:pb-4 select-none">
      {/* Header bar */}
      <div className="p-4 rounded-2xl bg-white border border-brand-border/80 shadow-soft flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-2xl bg-brand-primary text-white flex items-center justify-center shadow-md shadow-brand-primary/20">
              <Bot size={22} />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full ring-2 ring-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-brand-dark">AI Financial Advisor</h2>
              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                Full-App Intelligence
              </span>
            </div>
            <p className="text-[11px] text-brand-muted">
              Reads all accounts, transactions, budgets, goals & recurring bills (EN / සිංහල)
            </p>
          </div>
        </div>

        <button
          onClick={handleClearChat}
          className="p-2 rounded-xl text-brand-muted hover:text-financial-negative hover:bg-gray-100 transition-colors"
          title="Clear Conversation"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {/* Suggested Questions */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-2 scrollbar-none">
        {suggestedQuestions.map((q, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(q)}
            className="shrink-0 px-3 py-1.5 rounded-full bg-brand-mint/60 border border-brand-mintDark/70 text-brand-primary text-xs font-semibold hover:bg-brand-mint transition-colors active:scale-95"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto space-y-4 p-4 rounded-3xl bg-white/70 border border-brand-border/60 shadow-soft">
        {messages.map(msg => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-3 animate-card-enter ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold overflow-hidden ${
                  isUser
                    ? 'bg-brand-dark text-white'
                    : 'bg-brand-primary text-white shadow-sm'
                }`}
              >
                {isUser ? (
                  user.profile_image ? (
                    <img src={user.profile_image} alt={user.name} className="w-full h-full object-cover object-center" />
                  ) : (
                    <User size={15} />
                  )
                ) : (
                  <Bot size={15} />
                )}
              </div>

              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-3xl p-4 text-xs sm:text-sm leading-relaxed ${
                  isUser
                    ? 'bg-brand-primary text-white rounded-tr-none shadow-sm font-medium'
                    : 'bg-brand-bg text-brand-dark border border-brand-border/80 rounded-tl-none shadow-soft'
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.text}</p>

                {/* Connected Data Card */}
                {msg.categoryData && msg.categoryData.length > 0 && (
                  <div className="mt-3 p-3 rounded-2xl bg-white border border-brand-border shadow-xs text-brand-dark">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-brand-muted block mb-2">
                      Verified Category Breakdown
                    </span>
                    <div className="space-y-2">
                      {msg.categoryData.map(c => (
                        <div key={c.name} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                            <span className="font-semibold text-brand-dark">{c.name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-black text-brand-dark">{formatCurrency(c.amount, user.currency)}</span>
                            <span className="text-brand-muted font-bold text-[11px]">({c.percentage}%)</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Metrics Pill Grid */}
                {msg.metrics && msg.metrics.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                    {msg.metrics.map((m, i) => (
                      <div key={i} className="p-2.5 rounded-xl bg-white/95 border border-brand-border/60 text-brand-dark">
                        <span className="text-[10px] text-brand-muted block font-semibold truncate">{m.label}</span>
                        <span className="text-xs font-black text-brand-dark block mt-0.5">{m.value}</span>
                        {m.change && <span className="text-[10px] text-financial-positive font-bold">{m.change}</span>}
                      </div>
                    ))}
                  </div>
                )}

                {/* Action Shortcuts */}
                <div className="flex flex-wrap gap-2 mt-2">
                  {msg.referencedChart && (
                    <button
                      onClick={() => setCurrentScreen('analytics')}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-primary bg-brand-mint px-3 py-1.5 rounded-xl hover:bg-brand-mintDark transition-colors"
                    >
                      <PieChart size={13} />
                      <span>Open Analytics Chart</span>
                      <ArrowRight size={12} />
                    </button>
                  )}

                  {msg.actionScreen && msg.actionLabel && (
                    <button
                      onClick={() => setCurrentScreen(msg.actionScreen!)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-primary bg-brand-mint px-3 py-1.5 rounded-xl hover:bg-brand-mintDark transition-colors"
                    >
                      <span>{msg.actionLabel}</span>
                      <ArrowRight size={12} />
                    </button>
                  )}
                </div>

                <span
                  className={`text-[10px] block mt-1.5 ${
                    isUser ? 'text-white/70 text-right' : 'text-brand-muted'
                  }`}
                >
                  {msg.timestamp}
                </span>
              </div>
            </div>
          );
        })}

        {isTyping && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-brand-primary text-white flex items-center justify-center shrink-0">
              <Bot size={15} />
            </div>
            <div className="bg-brand-bg border border-brand-border rounded-2xl rounded-tl-none p-3.5 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-brand-primary animate-bounce [animation-delay:-0.3s]" />
              <span className="w-2 h-2 rounded-full bg-brand-primary animate-bounce [animation-delay:-0.15s]" />
              <span className="w-2 h-2 rounded-full bg-brand-primary animate-bounce" />
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input box */}
      <form
        onSubmit={e => {
          e.preventDefault();
          handleSend();
        }}
        className="mt-3 flex items-center gap-2 p-1.5 bg-white rounded-2xl border border-brand-border/80 shadow-soft"
      >
        <button
          type="button"
          onClick={() => handleSend('Give me a full summary')}
          className="p-2.5 rounded-xl text-brand-muted hover:text-brand-primary hover:bg-gray-100 transition-colors"
          title="Quick Full Financial Summary"
        >
          <Sparkles size={18} />
        </button>

        <input
          type="text"
          placeholder="Ask anything about accounts, transactions, budgets, goals, bills..."
          value={input}
          onChange={e => setInput(e.target.value)}
          className="flex-1 px-3 py-2 text-xs sm:text-sm bg-transparent outline-none text-brand-dark placeholder:text-gray-400"
        />

        <button
          type="submit"
          disabled={!input.trim()}
          className="p-2.5 rounded-xl bg-brand-primary text-white hover:bg-brand-hover disabled:opacity-40 disabled:pointer-events-none transition-all shadow-sm"
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
};
