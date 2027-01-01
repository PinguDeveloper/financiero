import { FairPriceCalculator } from "./components/FairPriceCalculator";
import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Icon } from "./components/Icon";
import { ThemeToggle } from "./components/ThemeToggle";
import { UpcomingInstallments } from "./components/UpcomingInstallments";
import { UserAccountMenu } from "./components/UserAccountMenu";
import { AnimatePresence, motion } from "framer-motion";
import { SavingsBoxesPanel } from "./components/SavingsBoxesPanel";
import { MotionSection } from "./lib/motion";
import { AddTransactionForm } from "./components/AddTransactionForm";
import { ChartsSection, IncomeByCategoryMini } from "./components/ChartsSection";
import { DashboardExtendedCharts } from "./components/DashboardExtendedCharts";
import { DashboardInsights } from "./components/DashboardInsights";
import { InstallmentsPanel } from "./components/InstallmentsPanel";
import { AssetsTabPanel } from "./components/AssetsTabPanel";
import { PriceAlertsCard } from "./components/PriceAlertsCard";
import { InvestmentsPanel } from "./components/InvestmentsPanel";
import { PageSkeleton } from "./components/PageSkeleton";
import { StatCards } from "./components/StatCards";
import { SubscriptionPanel } from "./components/SubscriptionPanel";
import { SubscriptionPaywall } from "./components/SubscriptionPaywall";
import { TransactionTable } from "./components/TransactionTable";
import { useAuth } from "./context/AuthContext";
import {
  availableMonths,
  filterByMonth,
  useFinance,
} from "./hooks/useFinance";
import { summarizeMonthCash } from "./lib/investmentCashFlow";
import { formatMonthLabel } from "./lib/format";

function currentYearMonth() {
  return new Date().toISOString().slice(0, 7);
}

type MainTab = "dashboard" | "gastos" | "parcelas" | "investimentos" | "ativos" | "alertas" | "assinatura";

const NAV = [
  { id: "dashboard", label: "Início", icon: "home" },
  { id: "gastos", label: "Gastos", icon: "receipt" },
  { id: "parcelas", label: "Parcelas", icon: "card" },
  { id: "investimentos", label: "Carteira", icon: "wallet" },
  { id: "alertas", label: "Alertas", icon: "bell" },
  { id: "assinatura", label: "Conta", icon: "user" },
] as const;

export default function App() {
  return <FinanceShell />;
}

function parseMainTab(value: string | null): MainTab {
  if (
    value === "gastos" ||
    value === "alertas" ||
    value === "parcelas" ||
    value === "investimentos" ||
    value === "ativos" ||
    value === "assinatura" ||
    value === "dashboard"
  ) {
    return value;
  }
  return "dashboard";
}

function FinanceShell() {
  const { user, subscription, refreshMe } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const showPaywall = subscription && !subscription.hasAccess;

  const initialTab = parseMainTab(searchParams.get("tab"));
  const [tab, setTab] = useState<MainTab>(initialTab);

  useEffect(() => {
    setTab(parseMainTab(searchParams.get("tab")));
  }, [searchParams]);

  function selectTab(next: MainTab) {
    setTab(next);
    const nextParams = new URLSearchParams(searchParams);
    if (next === "dashboard") nextParams.delete("tab");
    else nextParams.set("tab", next);
    const query = nextParams.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  useEffect(() => {
    if (subscription?.status !== "trial" || !subscription.hasAccess) return;
    const id = window.setInterval(() => void refreshMe(), 30_000);
    return () => clearInterval(id);
  }, [subscription?.status, subscription?.hasAccess, refreshMe]);

  const {
    transactions,
    addTransaction,
    removeTransaction,
    categories,
    installmentPlans,
    addInstallmentPlan,
    removeInstallmentPlan,
    payInstallment,
    investmentEntries,
    investmentSummary,
    addInvestment,
    removeInvestment,
    syncProventos,
    savingsBoxes,
    addSavingsBox,
    depositSavingsBox,
    removeSavingsBox,
    saveSavingsGoal,
    loading,
    error,
  } = useFinance();

  const [newOpen, setNewOpen] = useState(false);

  const months = useMemo(() => {
    const m = availableMonths(transactions, investmentEntries);
    const cur = currentYearMonth();
    if (m.length === 0) return [cur];
    if (!m.includes(cur)) return [cur, ...m];
    return m;
  }, [transactions, investmentEntries]);

  const [selectedMonth, setSelectedMonth] = useState(currentYearMonth);

  const effectiveMonth = months.includes(selectedMonth)
    ? selectedMonth
    : months[0] ?? currentYearMonth();

  const filtered = useMemo(
    () => filterByMonth(transactions, effectiveMonth),
    [transactions, effectiveMonth]
  );

  const monthSummary = useMemo(
    () => summarizeMonthCash(transactions, investmentEntries, effectiveMonth),
    [transactions, investmentEntries, effectiveMonth]
  );

  if (!user) return null;

  const section = tab === "ativos" ? "investimentos" : tab;
  const title = NAV.find((n) => n.id === section)?.label;
  const go = (next: MainTab) => {
    setNewOpen(false);
    selectTab(next);
  };

  return (
    <div className="min-h-screen md:pl-56">
      <nav aria-label="Seções principais" className="fixed inset-x-0 bottom-0 z-50 flex border-t border-surface-border bg-surface-raised pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:right-auto md:w-56 md:flex-col md:gap-1 md:border-r md:border-t-0 md:p-4">
        <p className="mb-6 hidden px-3 font-display text-lg font-bold text-ink md:block">Atlas Invest</p>
        {NAV.map(({ id, label, icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => go(id)}
            aria-current={section === id ? "page" : undefined}
            className={`flex flex-1 flex-col items-center gap-1 py-2 text-[11px] font-medium md:flex-none md:flex-row md:gap-3 md:rounded-xl md:px-3 md:py-2.5 md:text-sm ${
              section === id ? "text-accent md:bg-accent/10" : "text-slate-400 hover:text-ink"
            }`}
          >
            <Icon name={icon} />
            {label}
          </button>
        ))}
      </nav>

      <div className="mx-auto max-w-5xl px-4 pb-28 pt-5 sm:px-6 md:pb-10">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-ink">{title}</h1>
        <div className="flex flex-wrap items-center gap-2">
          {tab === "dashboard" || tab === "gastos" ? (
            <select aria-label="Mês de análise" value={effectiveMonth} onChange={(e) => setSelectedMonth(e.target.value)} className="rounded-xl border border-surface-border bg-surface-raised px-3 py-2 text-sm text-ink">
              {months.map((ym) => (
                <option key={ym} value={ym}>
                  {formatMonthLabel(ym)}
                </option>
              ))}
            </select>
          ) : null}
          <div className="relative">
            <button type="button" onClick={() => setNewOpen((o) => !o)} aria-expanded={newOpen} className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white">
              + Novo
            </button>
            {newOpen ? (
              <div className="absolute left-0 z-40 mt-2 w-48 rounded-xl border border-surface-border bg-surface-raised p-1 shadow-lg sm:left-auto sm:right-0">
                {([["gastos", "Gasto ou receita"], ["parcelas", "Parcelamento"], ["investimentos", "Investimento"]] as const).map(([id, label]) => (
                  <button key={id} type="button" onClick={() => go(id)} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-accent/10">
                    {label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          <ThemeToggle />
          <UserAccountMenu />
        </div>
      </header>

      {showPaywall ? (
        <SubscriptionPaywall subscription={subscription} onRefresh={refreshMe} />
      ) : null}

      {subscription?.status === "trial" && subscription.minutesLeft != null && subscription.hasAccess ? (
        <p className="mb-6 rounded-xl border border-accent/20 bg-accent/5 px-4 py-3 text-sm text-accent">
          Teste gratuito: {subscription.minutesLeft} min restante
          {subscription.minutesLeft === 1 ? "" : "s"}.
        </p>
      ) : null}

      {error && (
        <p className="mt-6 rounded-xl border border-expense/20 bg-expense/5 px-4 py-3 text-sm text-expense">
          {error}
        </p>
      )}

      <main className="min-h-[40vh]">
        {loading ? (
          <PageSkeleton />
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col gap-6"
            >
              {tab === "dashboard" && (
                <>
                  <StatCards income={monthSummary.income} expense={monthSummary.expense} balance={monthSummary.balance} highlightBalance />
                  <UpcomingInstallments plans={installmentPlans} />
                  <ChartsSection filtered={filtered} investmentEntries={investmentEntries} selectedMonth={effectiveMonth} />
                  <TransactionTable rows={[...filtered].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)} onRemove={removeTransaction} />
                  <MotionSection delay={0.05}>
                    <SavingsBoxesPanel boxes={savingsBoxes} onAdd={addSavingsBox} onDeposit={depositSavingsBox} onRemove={removeSavingsBox} onSaveGoal={saveSavingsGoal} />
                  </MotionSection>
                </>
              )}

              {tab === "gastos" && (
                <>
                  <AddTransactionForm categories={categories} onAdd={addTransaction} />
                  <TransactionTable rows={filtered} onRemove={removeTransaction} />
                  <DashboardInsights transactions={transactions} investmentEntries={investmentEntries} effectiveMonth={effectiveMonth} monthSummary={monthSummary} />
                  <DashboardExtendedCharts transactions={transactions} investmentEntries={investmentEntries} />
                  <IncomeByCategoryMini filtered={filtered} investmentEntries={investmentEntries} selectedMonth={effectiveMonth} />
                </>
              )}

              {section === "investimentos" && (
                <div className="flex gap-2">
                  {([["investimentos", "Minha carteira"], ["ativos", "Explorar ativos"]] as const).map(([id, label]) => (
                    <button key={id} type="button" onClick={() => go(id)} className={`rounded-xl px-4 py-2 text-sm font-semibold ${tab === id ? "bg-accent text-white" : "border border-surface-border text-slate-300"}`}>
                      {label}
                    </button>
                  ))}
                </div>
              )}

              {tab === "alertas" && (
                <>
                  <PriceAlertsCard />
                  <FairPriceCalculator />
                </>
              )}

              {tab === "parcelas" && (
                <InstallmentsPanel
                  categories={categories.expense}
                  plans={installmentPlans}
                  onCreate={addInstallmentPlan}
                  onRemovePlan={removeInstallmentPlan}
                  onPay={payInstallment}
                />
              )}

              {tab === "investimentos" && (
                <InvestmentsPanel
                  entries={investmentEntries}
                  summary={investmentSummary}
                  onAdd={addInvestment}
                  onRemove={removeInvestment}
                  onSyncProventos={syncProventos}
                />
              )}

              {tab === "ativos" && <AssetsTabPanel investmentEntries={investmentEntries} />}

              {tab === "assinatura" && (
                <SubscriptionPanel
                  subscription={subscription}
                  email={user.email}
                  onRefresh={refreshMe}
                />
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      </div>
    </div>
  );
}

