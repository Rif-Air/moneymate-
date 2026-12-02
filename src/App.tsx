import React from 'react';
import { FinanceProvider, useFinance } from './context/FinanceContext';
import { Header } from './components/common/Header';
import { Sidebar } from './components/common/Sidebar';
import { BottomNav } from './components/common/BottomNav';
import { SplashScreen } from './components/screens/SplashScreen';
import { OnboardingScreen } from './components/screens/OnboardingScreen';
import { AuthScreen } from './components/screens/AuthScreen';
import { DashboardScreen } from './components/screens/DashboardScreen';
import { TransactionsScreen } from './components/screens/TransactionsScreen';
import { IncomeScreen } from './components/screens/IncomeScreen';
import { ExpensesScreen } from './components/screens/ExpensesScreen';
import { AccountsScreen } from './components/screens/AccountsScreen';
import { AnalyticsScreen } from './components/screens/AnalyticsScreen';
import { BudgetsScreen } from './components/screens/BudgetsScreen';
import { GoalsScreen } from './components/screens/GoalsScreen';
import { RecurringScreen } from './components/screens/RecurringScreen';
import { ReportsScreen } from './components/screens/ReportsScreen';
import { AIAssistantScreen } from './components/screens/AIAssistantScreen';
import { SettingsScreen } from './components/screens/SettingsScreen';
import { ProfileScreen } from './components/screens/ProfileScreen';
import { AddTransactionModal } from './components/screens/AddTransactionModal';
import { AddAccountModal } from './components/screens/AddAccountModal';
import { TransactionDetailModal } from './components/screens/TransactionDetailModal';
import { RotateCcw, X, CheckCircle2, AlertTriangle } from 'lucide-react';

const MainLayout: React.FC = () => {
  const { currentScreen, isAuthenticated, toast, clearToast } = useFinance();

  // If on Splash or Onboarding
  if (currentScreen === 'splash') {
    return <SplashScreen />;
  }

  if (currentScreen === 'onboarding') {
    return <OnboardingScreen />;
  }

  // If unauthenticated, show AuthScreen
  if (!isAuthenticated || currentScreen === 'auth') {
    return <AuthScreen />;
  }

  const renderActiveScreen = () => {
    switch (currentScreen) {
      case 'dashboard':
        return <DashboardScreen />;
      case 'transactions':
        return <TransactionsScreen />;
      case 'income':
        return <IncomeScreen />;
      case 'expenses':
        return <ExpensesScreen />;
      case 'accounts':
        return <AccountsScreen />;
      case 'analytics':
        return <AnalyticsScreen />;
      case 'budgets':
        return <BudgetsScreen />;
      case 'goals':
        return <GoalsScreen />;
      case 'recurring':
        return <RecurringScreen />;
      case 'reports':
        return <ReportsScreen />;
      case 'ai-assistant':
        return <AIAssistantScreen />;
      case 'settings':
        return <SettingsScreen />;
      case 'profile':
        return <ProfileScreen />;
      default:
        return <DashboardScreen />;
    }
  };

  return (
    <div className="min-h-screen bg-brand-bg text-brand-dark flex">
      {/* Desktop Left Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen overflow-x-hidden">
        <Header />

        <main className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full">
          <div key={currentScreen} className="animate-page-enter">
            {renderActiveScreen()}
          </div>
        </main>

        {/* Mobile Sticky Bottom Nav */}
        <BottomNav />
      </div>

      {/* Global Modals */}
      <AddTransactionModal />
      <AddAccountModal />
      <TransactionDetailModal />

      {/* Floating Undo Toast (Section 16) */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 flex items-center gap-3 px-4 py-3 bg-brand-dark text-white rounded-2xl shadow-modal border border-white/10 animate-in slide-in-from-bottom-5 duration-200">
          <div className="flex items-center gap-2 text-xs font-semibold">
            {toast.type === 'error' ? (
              <AlertTriangle size={16} className="text-financial-negative" />
            ) : (
              <CheckCircle2 size={16} className="text-emerald-400" />
            )}
            <span>{toast.message}</span>
          </div>

          {toast.undoAction && (
            <button
              onClick={() => {
                toast.undoAction?.();
                clearToast();
              }}
              className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-emerald-300 font-bold text-xs flex items-center gap-1 transition-colors"
            >
              <RotateCcw size={12} />
              <span>Undo</span>
            </button>
          )}

          <button
            onClick={clearToast}
            className="p-1 text-white/60 hover:text-white rounded-lg transition-colors ml-1"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
};

export function App() {
  return (
    <FinanceProvider>
      <MainLayout />
    </FinanceProvider>
  );
}

export default App;
