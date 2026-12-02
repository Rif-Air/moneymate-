import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  User,
  Trash2,
  Mic,
  ArrowRight,
  PieChart,
} from 'lucide-react';
import { useFinance } from '../../context/FinanceContext';
import { AIMessage } from '../../types';
import { formatCurrency } from '../../utils/formatters';

export const AIAssistantScreen: React.FC = () => {
  const {
    user,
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
    setCurrentScreen,
  } = useFinance();

  const hasTransactions = transactions.length > 0;

  // Calculate highest expense category from actual stored records
  const categoryStats = React.useMemo(() => {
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

  const initialMessages: AIMessage[] = [
    {
      id: 'msg_welcome',
      sender: 'assistant',
      text: hasTransactions
        ? `Hello ${user.name}! I am your MoneyMate AI Financial Advisor. I have synchronized with your ${accounts.length} accounts and ${transactions.length} stored transactions. How can I help you today?`
        : `Hello ${user.name}! I am your MoneyMate AI Financial Advisor. You currently have a clean financial slate with 0 transactions recorded. Once you add income, expenses, or accounts, I can analyze your spending patterns in real time!`,
      timestamp: 'Just now',
    },
  ];

  const [messages, setMessages] = useState<AIMessage[]>(() => {
    const saved = localStorage.getItem('mm_ai_chat');
    return saved ? JSON.parse(saved) : initialMessages;
  });

  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem('mm_ai_chat', JSON.stringify(messages));
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const suggestedQuestions = hasTransactions
    ? [
        'Where am I spending the most?',
        'How much did I spend this month?',
        'How much did I save?',
        'How much money do I have across my accounts?',
        'මේ මාසේ මගේ වියදම් කොහොමද?',
      ]
    : [
        'How much money do I have?',
        'How do I add an expense?',
        'Can I track multiple accounts?',
      ];

  // Real-time AI Query Processor
  const generateResponse = (query: string): Omit<AIMessage, 'id' | 'timestamp'> => {
    const lower = query.toLowerCase().trim();

    // Zero-data handling
    if (!hasTransactions && (lower.includes('spend') || lower.includes('where') || lower.includes('save') || query.includes('වියදම්'))) {
      return {
        sender: 'assistant',
        text: `You have not recorded any transactions yet. Your current balance is ${formatCurrency(totalBalance, user.currency)} across ${accounts.length} accounts. Once you record your first income or expense, I can break down your habits with verified charts!`,
        metrics: [
          { label: 'Total Balance', value: formatCurrency(totalBalance, user.currency) },
          { label: 'Transactions', value: '0' },
        ],
      };
    }

    // Sinhala query
    if (query.includes('වියදම්') || query.includes('මාසේ')) {
      return {
        sender: 'assistant',
        text: `ඔයාගේ මේ මාසේ වියදම ${formatCurrency(monthlyExpenses, user.currency)}. ${
          topCategory ? `වැඩිම වියදම ${topCategory.name} (${formatCurrency(topCategory.amount, user.currency)}) වලට ගිහින් තියෙනවා.` : ''
        } ඔයාගේ වියදම් Analytics වලින් සජීවීව බලාගන්න පුළුවන්.`,
        referencedChart: 'category_breakdown',
        categoryData: categoryStats.slice(0, 3),
        metrics: [
          { label: 'මුළු වියදම', value: formatCurrency(monthlyExpenses, user.currency) },
          { label: 'ඉතිරිය', value: formatCurrency(monthlySavings, user.currency) },
        ],
      };
    }

    // "Where am I spending the most?"
    if (lower.includes('where') || lower.includes('most') || lower.includes('biggest')) {
      if (!topCategory) {
        return {
          sender: 'assistant',
          text: `You have no recorded expenses yet, so there is no top spending category.`,
        };
      }
      return {
        sender: 'assistant',
        text: `${topCategory.name} is your highest expense category, totaling ${formatCurrency(topCategory.amount, user.currency)} (${topCategory.percentage}% of all expenses). Here is your verified category breakdown:`,
        referencedChart: 'category_breakdown',
        categoryData: categoryStats.slice(0, 4),
        metrics: [
          { label: 'Top Category', value: topCategory.name },
          { label: 'Category Outflow', value: formatCurrency(topCategory.amount, user.currency) },
          { label: 'Expense Share', value: `${topCategory.percentage}%` },
        ],
      };
    }

    // "How much did I spend?"
    if (lower.includes('spend') || lower.includes('spent') || lower.includes('expense')) {
      return {
        sender: 'assistant',
        text: `You have spent a total of ${formatCurrency(totalExpenses, user.currency)} across ${transactions.filter(t => t.type === 'expense').length} expense transactions. Your monthly savings is ${formatCurrency(monthlySavings, user.currency)}.`,
        referencedChart: 'spending_trend',
        metrics: [
          { label: 'Total Expenses', value: formatCurrency(totalExpenses, user.currency) },
          { label: 'Total Income', value: formatCurrency(totalIncome, user.currency) },
          { label: 'Savings Rate', value: `${monthlySavingsRate}%` },
        ],
      };
    }

    // "How much did I save?"
    if (lower.includes('save') || lower.includes('saved') || lower.includes('savings')) {
      return {
        sender: 'assistant',
        text: `You have accumulated ${formatCurrency(monthlySavings, user.currency)} in net savings from your total income of ${formatCurrency(totalIncome, user.currency)} (${monthlySavingsRate}% savings rate).`,
        referencedChart: 'savings_progress',
        metrics: [
          { label: 'Net Savings', value: formatCurrency(monthlySavings, user.currency) },
          { label: 'Savings Rate', value: `${monthlySavingsRate}%` },
          { label: 'Stored Balance', value: formatCurrency(totalBalance, user.currency) },
        ],
      };
    }

    // "How much money do I have across my accounts?"
    if (lower.includes('account') || lower.includes('balance') || lower.includes('how much money')) {
      return {
        sender: 'assistant',
        text: `You have a total of ${formatCurrency(totalBalance, user.currency)} stored across ${accounts.length} accounts:`,
        metrics: accounts.map(a => ({
          label: a.name,
          value: formatCurrency(a.balance, a.currency),
        })),
      };
    }

    // Default response
    return {
      sender: 'assistant',
      text: `Based on your real stored data, your stored balance is ${formatCurrency(totalBalance, user.currency)} with ${formatCurrency(totalIncome, user.currency)} in total income and ${formatCurrency(totalExpenses, user.currency)} in total expenses across ${transactions.length} transactions.`,
      metrics: [
        { label: 'Total Balance', value: formatCurrency(totalBalance, user.currency) },
        { label: 'Total Income', value: formatCurrency(totalIncome, user.currency) },
        { label: 'Total Expenses', value: formatCurrency(totalExpenses, user.currency) },
      ],
    };
  };

  const handleSend = (textToSend?: string) => {
    const q = textToSend || input;
    if (!q.trim()) return;

    const userMsg: AIMessage = {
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
      const aiMsg: AIMessage = {
        ...response,
        id: `msg_ai_${Date.now()}`,
        timestamp: 'Just now',
      };
      setMessages(prev => [...prev, aiMsg]);
      setIsTyping(false);
    }, 600);
  };

  const handleClearChat = () => {
    setMessages(initialMessages);
    localStorage.removeItem('mm_ai_chat');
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
                IndexedDB Connected
              </span>
            </div>
            <p className="text-[11px] text-brand-muted">
              Live queries powered strictly by your stored financial records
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
              className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                  isUser
                    ? 'bg-brand-dark text-white'
                    : 'bg-brand-primary text-white shadow-sm'
                }`}
              >
                {isUser ? <User size={15} /> : <Bot size={15} />}
              </div>

              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-3xl p-4 text-xs sm:text-sm leading-relaxed ${
                  isUser
                    ? 'bg-brand-primary text-white rounded-tr-none shadow-sm font-medium'
                    : 'bg-brand-bg text-brand-dark border border-brand-border/80 rounded-tl-none shadow-soft'
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.text}</p>

                {/* Connected Data Card (AI + Chart Connection) */}
                {msg.categoryData && msg.categoryData.length > 0 && (
                  <div className="mt-3 p-3 rounded-2xl bg-white border border-brand-border shadow-xs text-brand-dark">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-brand-muted block mb-2">
                      Verified Data Breakdown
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
                  <div className="grid grid-cols-2 gap-2 mt-3">
                    {msg.metrics.map((m, i) => (
                      <div key={i} className="p-2 rounded-xl bg-white/90 border border-brand-border/60 text-brand-dark">
                        <span className="text-[10px] text-brand-muted block font-semibold truncate">{m.label}</span>
                        <span className="text-xs font-black text-brand-dark block mt-0.5">{m.value}</span>
                        {m.change && <span className="text-[10px] text-financial-positive font-bold">{m.change}</span>}
                      </div>
                    ))}
                  </div>
                )}

                {msg.referencedChart && (
                  <button
                    onClick={() => setCurrentScreen('analytics')}
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-brand-primary bg-brand-mint px-3 py-1.5 rounded-xl hover:bg-brand-mintDark transition-colors"
                  >
                    <PieChart size={13} />
                    <span>View Interactive Chart in Analytics</span>
                    <ArrowRight size={12} />
                  </button>
                )}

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
          onClick={() => handleSend('How much money do I have across my accounts?')}
          className="p-2.5 rounded-xl text-brand-muted hover:text-brand-primary hover:bg-gray-100 transition-colors"
          title="Quick Balance Insight"
        >
          <Sparkles size={18} />
        </button>

        <input
          type="text"
          placeholder="Ask anything about your money, expenses, or savings..."
          value={input}
          onChange={e => setInput(e.target.value)}
          className="flex-1 px-3 py-2 text-xs sm:text-sm bg-transparent outline-none text-brand-dark placeholder:text-gray-400"
        />

        <button
          type="button"
          onClick={() => handleSend('How much did I spend?')}
          className="p-2.5 rounded-xl text-brand-muted hover:text-brand-primary hover:bg-gray-100 transition-colors"
          title="Voice query simulation"
        >
          <Mic size={18} />
        </button>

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
