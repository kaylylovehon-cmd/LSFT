import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  History,
  Inbox,
  ListOrdered,
  Plus,
  Printer,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  DeletionLog,
  EXPENSE_CATEGORIES,
  FinanceSubTab,
  INCOME_CATEGORIES,
  LedgerTypeFilter,
  Project,
  RoleMode,
  Transaction,
  filterTransactionsByMonth,
  formatLSD,
  formatThaiMonth,
  getAvailableMonths,
  getOpeningBalanceBeforeMonth,
} from '../types/transparency';
import { exportBankStatementExcel } from '../utils/exportStatementExcel';
import { PieChartCanvas } from './PieChartCanvas';

interface FinanceTabProps {
  role: RoleMode;
  projects: Project[];
  transactions: Transaction[];
  deletionLogs: DeletionLog[];
  financeSubTab: FinanceSubTab;
  financeMonth: string;
  onChangeSubTab: (subTab: FinanceSubTab) => void;
  onChangeMonth: (month: string) => void;
  onOpenTransactionModal: () => void;
  onOpenDeleteTransaction: (txId: string) => void;
}

const FINANCE_PIE_LABELS = [
  'รายได้ (Income)',
  'ค่าใช้จ่าย (Expense)',
  'คงเหลือ (Remaining Balance)',
];
const FINANCE_PIE_COLORS = ['#15803d', '#c2261d', '#c9a24e'];

export function FinanceTab({
  role,
  projects,
  transactions,
  deletionLogs,
  financeSubTab,
  financeMonth,
  onChangeSubTab,
  onChangeMonth,
  onOpenTransactionModal,
  onOpenDeleteTransaction,
}: FinanceTabProps) {
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<LedgerTypeFilter>('all');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerCategoryFilter, setLedgerCategoryFilter] = useState('all');
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const availableMonths = useMemo(
    () => getAvailableMonths(transactions),
    [transactions]
  );

  const currentMonthIdx = availableMonths.indexOf(financeMonth);
  const canPrevMonth = currentMonthIdx > 0;
  const canNextMonth =
    currentMonthIdx !== -1 && currentMonthIdx < availableMonths.length - 1;

  const monthLabel = formatThaiMonth(financeMonth);

  const monthTxs = useMemo(
    () => filterTransactionsByMonth(transactions, financeMonth),
    [transactions, financeMonth]
  );

  const openingBalance = useMemo(
    () => getOpeningBalanceBeforeMonth(transactions, financeMonth),
    [transactions, financeMonth]
  );

  const {
    totalIncome,
    totalExpense,
    incomeCount,
    expenseCount,
    monthlyNet,
    endingBalance,
    pieData,
    pieTotal,
    incPct,
    expPct,
    balPct,
  } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    let incCnt = 0;
    let expCnt = 0;

    monthTxs.forEach((tx) => {
      const amt = Number(tx.amount);
      if (tx.type === 'income') {
        inc += amt;
        incCnt++;
      } else {
        exp += amt;
        expCnt++;
      }
    });

    const mNet = inc - exp;
    const endBal = openingBalance + mNet;
    const posBal = Math.max(endBal, 0);
    const total = inc + exp + posBal;

    return {
      totalIncome: inc,
      totalExpense: exp,
      incomeCount: incCnt,
      expenseCount: expCnt,
      monthlyNet: mNet,
      endingBalance: endBal,
      pieData: [inc, exp, posBal],
      pieTotal: total,
      incPct: total > 0 ? (inc / total) * 100 : 0,
      expPct: total > 0 ? (exp / total) * 100 : 0,
      balPct: total > 0 ? (posBal / total) * 100 : 0,
    };
  }, [monthTxs, openingBalance]);

  const filteredDisplayLedger = useMemo(() => {
    const sortedAsc = [...monthTxs].sort((a, b) => {
      const dtA = `${a.date} ${a.time || '00:00'}`;
      const dtB = `${b.date} ${b.time || '00:00'}`;
      return dtA.localeCompare(dtB) || a.id.localeCompare(b.id);
    });

    let runningBalance = openingBalance;
    const enrichedAsc = sortedAsc.map((tx) => {
      const amt = Number(tx.amount);
      if (tx.type === 'income') {
        runningBalance += amt;
      } else {
        runningBalance -= amt;
      }
      return { ...tx, runningBalance };
    });

    const query = ledgerSearch.toLowerCase().trim();
    return enrichedAsc.reverse().filter((tx) => {
      if (ledgerTypeFilter !== 'all' && tx.type !== ledgerTypeFilter) return false;
      if (ledgerCategoryFilter !== 'all' && tx.category !== ledgerCategoryFilter) return false;
      if (query) {
        const hay = `${tx.id} ${tx.title} ${tx.category} ${tx.party} ${tx.updatedBy || ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [monthTxs, openingBalance, ledgerTypeFilter, ledgerCategoryFilter, ledgerSearch]);

  const incomeGroups = useMemo(
    () =>
      INCOME_CATEGORIES.map((cat) => {
        const items = monthTxs.filter(
          (tx) => tx.type === 'income' && tx.category === cat.name
        );
        const subtotal = items.reduce((s, tx) => s + Number(tx.amount), 0);
        return { categoryName: cat.name, subtotal, items };
      }),
    [monthTxs]
  );

  const expenseGroups = useMemo(
    () =>
      EXPENSE_CATEGORIES.map((cat) => {
        const items = monthTxs.filter(
          (tx) => tx.type === 'expense' && tx.category === cat.name
        );
        const subtotal = items.reduce((s, tx) => s + Number(tx.amount), 0);
        return { categoryName: cat.name, subtotal, items };
      }),
    [monthTxs]
  );

  return (
    <section className="space-y-6">
      {/* Header & Monthly Selector (No Quarterly or "ทั้งหมด") */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-ink">
            งบการเงิน
          </h2>
          <p className="text-sm text-ink-2 mt-1">
            ภาพรวมสัดส่วนรายได้ ค่าใช้จ่าย และยอดคงเหลือสุทธิประจำเดือน พร้อมรายงานแบบละเอียดและงบกำไรขาดทุน
          </p>
        </div>

        {/* Monthly Filter Control (ประจำเดือน) */}
        <div className="flex flex-wrap items-center gap-2 no-print">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-2">
            <Calendar className="w-4 h-4 text-brand" />
            <span>ประจำเดือน:</span>
          </span>
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              disabled={!canPrevMonth}
              onClick={() => canPrevMonth && onChangeMonth(availableMonths[currentMonthIdx - 1])}
              aria-label="เดือนก่อนหน้า"
              className="press h-9 w-9 rounded-lg border border-line-strong bg-surface flex items-center justify-center text-ink-2 hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <select
              value={financeMonth}
              onChange={(e) => onChangeMonth(e.target.value)}
              aria-label="เลือกเดือน"
              className="h-9 rounded-lg border border-brand bg-brand px-3.5 text-[13px] font-medium text-white focus:outline-none cursor-pointer"
            >
              {availableMonths.map((ym) => (
                <option key={ym} value={ym} className="bg-surface text-ink">
                  ประจำเดือน {formatThaiMonth(ym)}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!canNextMonth}
              onClick={() => canNextMonth && onChangeMonth(availableMonths[currentMonthIdx + 1])}
              aria-label="เดือนถัดไป"
              className="press h-9 w-9 rounded-lg border border-line-strong bg-surface flex items-center justify-center text-ink-2 hover:text-ink disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* SUB-TABS SWITCHER: แบบละเอียด vs แบบสรุป (Visible to both Public & Admin) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-4 no-print">
        <div className="bg-raised p-1 rounded-xl border border-line inline-flex flex-wrap items-center gap-1 self-start">
          <button
            type="button"
            onClick={() => onChangeSubTab('detailed')}
            className={
              financeSubTab === 'detailed'
                ? 'press flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-surface text-ink shadow-xs border border-line cursor-pointer whitespace-nowrap'
                : 'press flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-ink-2 hover:text-ink cursor-pointer whitespace-nowrap'
            }
          >
            <ListOrdered className="w-4 h-4" />
            <span>แบบละเอียด</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeSubTab('summary')}
            className={
              financeSubTab === 'summary'
                ? 'press flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-surface text-ink shadow-xs border border-line cursor-pointer whitespace-nowrap'
                : 'press flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-ink-2 hover:text-ink cursor-pointer whitespace-nowrap'
            }
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>แบบสรุป</span>
          </button>
        </div>

        {/* Contextual Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {role === 'admin' && (
            <button
              type="button"
              onClick={onOpenTransactionModal}
              className="press inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-brand hover:bg-brand-deep text-white font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>+ บันทึกรายรับ-รายจ่าย</span>
            </button>
          )}
          {financeSubTab === 'summary' && (
            <>
              <button
                type="button"
                disabled={isExportingExcel}
                onClick={async () => {
                  try {
                    setIsExportingExcel(true);
                    await exportBankStatementExcel({
                      financeMonth,
                      openingBalance,
                      transactions: monthTxs,
                      projects,
                    });
                  } finally {
                    setIsExportingExcel(false);
                  }
                }}
                className="press inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-good hover:bg-good/90 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>
                  {isExportingExcel ? 'กำลังสร้างไฟล์ Excel...' : 'ดาวน์โหลด Excel (Statement)'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="press inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-surface hover:bg-raised text-ink border border-line-strong text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-4 h-4 text-brand" />
                <span>พิมพ์รายงานงบการเงิน</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* TOP SECTION: FULL PIE CHART (3 SLICES) */}
      <div className="bg-surface rounded-2xl p-6 border border-line">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 pb-4 border-b border-line">
          <div>
            <h3 className="font-display text-base sm:text-lg font-semibold text-ink">
              สัดส่วนโครงสร้างทางการเงิน (รายได้ · ค่าใช้จ่าย · คงเหลือสะสม)
            </h3>
            <p className="text-xs text-ink-3 mt-0.5">
              งวดบัญชี: ประจำเดือน {monthLabel} · ยอดยกมาจากเดือนก่อน:{' '}
              <strong className="font-mono text-ink">{formatLSD(openingBalance)}</strong>
            </p>
          </div>
          <div className="text-xs font-mono text-ink-2 bg-raised px-3 py-1.5 rounded-lg border border-line">
            ยอดยกมาเดือนก่อน: {formatLSD(openingBalance)}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Full Pie Chart */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            {pieTotal === 0 ? (
              <div className="w-[260px] h-[260px] rounded-full bg-raised border border-line flex flex-col items-center justify-center text-center p-6 text-ink-3">
                <Inbox className="w-8 h-8 mb-2 opacity-50" />
                <span className="text-xs">ไม่มีรายการรับ-จ่ายในเดือน {monthLabel}</span>
              </div>
            ) : (
              <PieChartCanvas
                labels={FINANCE_PIE_LABELS}
                data={pieData}
                colors={FINANCE_PIE_COLORS}
                tooltipFormatter={(val) => {
                  const pct = pieTotal > 0 ? ((val / pieTotal) * 100).toFixed(1) : '0';
                  return ` ${val.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                  })} LSD (${pct}%)`;
                }}
              />
            )}
          </div>

          {/* 3 Summary Rows Matching the 3 Slices */}
          <div className="lg:col-span-7 divide-y divide-line border-y border-line">
            {/* Slice 1: รายได้ */}
            <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-good-soft flex items-center justify-center text-good shrink-0">
                  <ArrowDownLeft className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-good" />
                    <span className="text-sm font-semibold text-ink">รายได้ประจำเดือน (Income)</span>
                  </div>
                  <p className="text-xs text-ink-3 mt-0.5">
                    จาก {incomeCount} รายการรับเงินเข้าบัญชีในเดือนนี้
                  </p>
                </div>
              </div>
              <div className="text-left sm:text-right">
                <div className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-good">
                  {formatLSD(totalIncome)}
                </div>
                <div className="text-xs font-mono tabular-nums text-ink-3">
                  สัดส่วน {incPct.toFixed(1)}%
                </div>
              </div>
            </div>

            {/* Slice 2: ค่าใช้จ่าย */}
            <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-bad-soft flex items-center justify-center text-bad shrink-0">
                  <ArrowUpRight className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-bad" />
                    <span className="text-sm font-semibold text-ink">ค่าใช้จ่ายประจำเดือน (Expense)</span>
                  </div>
                  <p className="text-xs text-ink-3 mt-0.5">
                    จาก {expenseCount} รายการเบิกจ่ายในเดือนนี้
                  </p>
                </div>
              </div>
              <div className="text-left sm:text-right">
                <div className="text-xl sm:text-2xl font-semibold font-mono tabular-nums text-bad">
                  {formatLSD(totalExpense)}
                </div>
                <div className="text-xs font-mono tabular-nums text-ink-3">
                  สัดส่วน {expPct.toFixed(1)}%
                </div>
              </div>
            </div>

            {/* Slice 3: คงเหลือสุทธิ (รวมยอดยกมาจากเดือนก่อน) */}
            <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-warn-soft flex items-center justify-center text-warn shrink-0">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-gold" />
                    <span className="text-sm font-semibold text-ink">
                      คงเหลือสุทธิ ณ สิ้นเดือน (Ending Balance)
                    </span>
                  </div>
                  <p className="text-xs text-ink-3 mt-0.5">
                    ยอดยกมา ({formatLSD(openingBalance)}) + รายได้ ({formatLSD(totalIncome)}) - ค่าใช้จ่าย ({formatLSD(totalExpense)})
                  </p>
                </div>
              </div>
              <div className="text-left sm:text-right">
                <div
                  className={`text-xl sm:text-2xl font-semibold font-mono tabular-nums ${
                    endingBalance < 0 ? 'text-bad' : 'text-ink'
                  }`}
                >
                  {formatLSD(endingBalance)}
                </div>
                <div className="text-xs font-mono tabular-nums text-ink-3">
                  สัดส่วน {balPct.toFixed(1)}%
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SUB-TAB 1: แบบละเอียด (VISIBLE TO PUBLIC & ADMIN) */}
      {financeSubTab === 'detailed' && (
        <div className="space-y-4">
          {/* Search & Filter Bar */}
          <div className="bg-surface rounded-2xl p-4 border border-line flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-ink-3 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={ledgerSearch}
                onChange={(e) => setLedgerSearch(e.target.value)}
                placeholder="ค้นหารายการ, รายละเอียด, ที่มาของเงิน, ผู้รับเงิน หรือเลขที่อ้างอิง..."
                className="w-full bg-paper border border-line-strong focus:border-brand rounded-xl pl-10 pr-4 py-2 text-sm text-ink placeholder-ink-3 focus:outline-none transition-colors"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Type Filter */}
              <div className="bg-raised p-1 rounded-lg border border-line flex items-center text-xs">
                {(
                  [
                    { key: 'all', label: 'ทั้งหมด' },
                    { key: 'income', label: 'รายได้' },
                    { key: 'expense', label: 'ค่าใช้จ่าย' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setLedgerTypeFilter(item.key)}
                    className={
                      ledgerTypeFilter === item.key
                        ? 'px-3 py-1.5 rounded-md bg-surface text-ink font-medium shadow-xs border border-line cursor-pointer'
                        : 'px-3 py-1.5 rounded-md text-ink-2 hover:text-ink cursor-pointer'
                    }
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Category Filter */}
              <select
                value={ledgerCategoryFilter}
                onChange={(e) => setLedgerCategoryFilter(e.target.value)}
                className="bg-paper border border-line-strong focus:border-brand rounded-lg px-3.5 py-2 text-xs sm:text-sm text-ink focus:outline-none"
              >
                <option value="all">ทุกหมวดหมู่บัญชี</option>
                {INCOME_CATEGORIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    รายได้: {c.name}
                  </option>
                ))}
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    ค่าใช้จ่าย: {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Opening Balance Carryover Banner */}
          <div className="bg-paper rounded-xl px-4 py-3 border border-line flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-ink-2">
              ยอดเงินคงเหลือยกมาจากเดือนก่อนหน้า (นำมาคำนวณคงเหลือสะสมในตารางอัตโนมัติ):
            </span>
            <span className="font-mono font-semibold text-ink">
              {formatLSD(openingBalance)}
            </span>
          </div>

          {/* Detailed Ledger Table */}
          <div className="bg-surface rounded-2xl border border-line overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-line bg-raised/70 text-[12px] text-ink-3">
                    <th className="py-3 px-4 font-medium whitespace-nowrap">วัน-เวลาที่บันทึก</th>
                    <th className="py-3 px-4 font-medium min-w-[230px]">รายการ &amp; หมวดหมู่</th>
                    <th className="py-3 px-4 font-medium min-w-[250px]">โครงการ / ที่มาของเงิน</th>
                    <th className="py-3 px-4 font-medium text-right whitespace-nowrap">รายรับ (LSD)</th>
                    <th className="py-3 px-4 font-medium text-right whitespace-nowrap">รายจ่าย (LSD)</th>
                    <th className="py-3 px-4 font-medium text-right whitespace-nowrap">คงเหลือสะสม (LSD)</th>
                    <th className="py-3 px-4 font-medium min-w-[155px]">ชื่อผู้อัปเดต</th>
                    {role === 'admin' && (
                      <th className="py-3 px-4 font-medium text-center whitespace-nowrap">จัดการ</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-sm">
                  {filteredDisplayLedger.map((tx) => {
                    const isInc = tx.type === 'income';
                    const projObj = projects.find((p) => p.id === tx.projectId);
                    const catBadgeClass = isInc
                      ? 'bg-good-soft text-good'
                      : tx.category === 'เพิ่มงบประมาณโครงการ'
                      ? 'bg-warn-soft text-warn'
                      : 'bg-bad-soft text-bad';

                    return (
                      <tr key={tx.id} className="hover:bg-paper transition-colors">
                        <td className="py-3.5 px-4 whitespace-nowrap align-top">
                          <div className="font-mono text-xs text-ink">
                            {tx.date}{' '}
                            <span className="text-ink-2">{tx.time || '00:00'} น.</span>
                          </div>
                          <div className="font-mono text-[11px] text-ink-3 mt-0.5">{tx.id}</div>
                        </td>
                        <td className="py-3.5 px-4 min-w-[230px] align-top">
                          <div className="font-medium text-ink leading-relaxed">{tx.title}</div>
                          <div className="mt-1.5">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium ${catBadgeClass}`}
                            >
                              {tx.category}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 min-w-[250px] align-top">
                          {projObj && (
                            <div className="text-[12px] text-brand font-medium leading-relaxed mb-0.5">
                              โครงการ: {projObj.id} · {projObj.name}
                            </div>
                          )}
                          <div className="text-xs text-ink-2 leading-relaxed">{tx.party}</div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap align-top text-good">
                          {isInc
                            ? '+' +
                              Number(tx.amount).toLocaleString('en-US', {
                                minimumFractionDigits: 2,
                              })
                            : '-'}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap align-top text-bad">
                          {!isInc
                            ? '-' +
                              Number(tx.amount).toLocaleString('en-US', {
                                minimumFractionDigits: 2,
                              })
                            : '-'}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-medium tabular-nums text-ink whitespace-nowrap align-top">
                          {tx.runningBalance.toLocaleString('en-US', {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="py-3.5 px-4 min-w-[155px] align-top">
                          <span className="text-xs text-ink-2 leading-relaxed block">
                            {tx.updatedBy || 'เหรัญญิกพรรค (Admin)'}
                          </span>
                        </td>
                        {role === 'admin' && (
                          <td className="py-3.5 px-4 text-center whitespace-nowrap align-top">
                            <button
                              type="button"
                              onClick={() => onOpenDeleteTransaction(tx.id)}
                              className="press inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-bad-soft hover:bg-bad text-bad hover:text-white text-xs font-medium transition-colors cursor-pointer"
                              title="ลบรายการนี้ (บังคับระบุเหตุผล)"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>ลบ</span>
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}

                  {/* Brought-Forward Opening Balance Row */}
                  {ledgerTypeFilter === 'all' &&
                    ledgerCategoryFilter === 'all' &&
                    !ledgerSearch.trim() && (
                      <tr className="bg-raised/45 text-xs">
                        <td className="py-3 px-4 whitespace-nowrap font-mono text-ink-3">
                          {financeMonth}-01
                        </td>
                        <td colSpan={4} className="py-3 px-4 font-medium text-ink-2">
                          ยอดเงินคงเหลือยกมาจากเดือนก่อนหน้า (Balance Brought Forward)
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-ink whitespace-nowrap">
                          {openingBalance.toLocaleString('en-US', {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td
                          colSpan={role === 'admin' ? 2 : 1}
                          className="py-3 px-4 text-ink-3"
                        >
                          ระบบบัญชีอัตโนมัติ
                        </td>
                      </tr>
                    )}
                </tbody>
              </table>
            </div>

            {filteredDisplayLedger.length === 0 && (
              <div className="py-8 text-center text-ink-3 border-t border-line">
                <Inbox className="w-8 h-8 mx-auto mb-1.5 opacity-40" />
                <p className="text-xs">
                  ไม่มีรายการรับ-จ่ายใหม่ในเดือน {monthLabel} (มียอดยกมาจากเดือนก่อน{' '}
                  <strong className="font-mono text-ink">{formatLSD(openingBalance)}</strong>)
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: แบบสรุป (งบกำไรขาดทุน / INCOME STATEMENT FORMAT) */}
      {financeSubTab === 'summary' && (
        <div className="bg-surface rounded-2xl border border-line overflow-hidden">
          <div className="bg-raised/60 px-6 py-6 border-b border-line text-center sm:text-left flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-brand">
                พรรคก้าวหน้าพัฒนาชาติ
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-semibold text-ink mt-0.5">
                งบกำไรขาดทุน (Income Statement)
              </h3>
              <p className="text-xs text-ink-2 mt-1">
                สำหรับงวดบัญชี: ประจำเดือน {monthLabel} · หน่วย: LSD
              </p>
            </div>
            <div className="text-xs font-mono text-ink-2 bg-surface px-3.5 py-2 rounded-lg border border-line-strong self-center sm:self-auto">
              สกุลเงิน: LSD
            </div>
          </div>

          <div className="p-4 sm:p-6">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b-2 border-ink/20 text-xs font-semibold text-ink-2 bg-paper">
                    <th className="py-3 px-4 w-2/5">หัวข้อรายได้ / ค่าใช้จ่าย</th>
                    <th className="py-3 px-4 w-2/5">รายละเอียดรายได้ / รายละเอียดค่าใช้จ่าย</th>
                    <th className="py-3 px-4 text-right w-1/5">จำนวนเงิน (LSD)</th>
                  </tr>
                </thead>
                <tbody className="text-sm divide-y divide-line">
                  {/* SECTION 1: หัวข้อรายได้ */}
                  <tr className="bg-good-soft/60">
                    <td colSpan={3} className="py-3 px-4 font-display font-semibold text-ink text-base">
                      รายได้ (Revenue)
                    </td>
                  </tr>

                  {incomeGroups.map((grp, grpIdx) => (
                    <FragmentGroup
                      key={`inc-${grp.categoryName}`}
                      indexLabel={`1.${grpIdx + 1}`}
                      categoryName={grp.categoryName}
                      subtotal={grp.subtotal}
                      items={grp.items}
                      projects={projects}
                      type="income"
                    />
                  ))}

                  {/* Total Income Line */}
                  <tr className="bg-good-soft/80 border-t-2 border-good/30 font-semibold">
                    <td colSpan={2} className="py-3.5 px-4 text-good">
                      รวมรายได้ทั้งสิ้น (Total Revenue)
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-base text-good whitespace-nowrap">
                      {formatLSD(totalIncome)}
                    </td>
                  </tr>

                  {/* SECTION 2: หัวข้อค่าใช้จ่าย */}
                  <tr className="bg-bad-soft/60">
                    <td colSpan={3} className="py-3 px-4 font-display font-semibold text-ink text-base">
                      ค่าใช้จ่าย (Expenses)
                    </td>
                  </tr>

                  {expenseGroups.map((grp, grpIdx) => (
                    <FragmentGroup
                      key={`exp-${grp.categoryName}`}
                      indexLabel={`2.${grpIdx + 1}`}
                      categoryName={grp.categoryName}
                      subtotal={grp.subtotal}
                      items={grp.items}
                      projects={projects}
                      type="expense"
                    />
                  ))}

                  {/* Total Expenses Line */}
                  <tr className="bg-bad-soft/80 border-t-2 border-bad/30 font-semibold">
                    <td colSpan={2} className="py-3.5 px-4 text-bad">
                      รวมค่าใช้จ่ายทั้งสิ้น (Total Expenses)
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-base text-bad whitespace-nowrap">
                      {formatLSD(totalExpense)}
                    </td>
                  </tr>

                  {/* SECTION 3: กำไร (ขาดทุน) สุทธิประจำเดือน */}
                  <tr className="bg-paper font-semibold border-t-2 border-line-strong">
                    <td className="py-3.5 px-4 text-ink">
                      {monthlyNet >= 0
                        ? 'ส่วนต่างรับ-จ่ายสุทธิประจำเดือน (Monthly Net Surplus)'
                        : 'ส่วนต่างรับ-จ่ายสุทธิประจำเดือน (Monthly Net Deficit)'}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono text-ink-3">
                      รายได้เดือนนี้ ({formatLSD(totalIncome)}) - ค่าใช้จ่ายเดือนนี้ ({formatLSD(totalExpense)})
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-mono tabular-nums text-base whitespace-nowrap ${
                        monthlyNet >= 0 ? 'text-good' : 'text-bad'
                      }`}
                    >
                      {formatLSD(monthlyNet, true)}
                    </td>
                  </tr>

                  {/* SECTION 4: ยอดยกมาจากเดือนก่อนหน้า */}
                  <tr className="bg-raised/50 font-semibold">
                    <td className="py-3.5 px-4 text-ink">
                      บวก: เงินคงเหลือยกมาจากเดือนก่อนหน้า (Balance Brought Forward)
                    </td>
                    <td className="py-3.5 px-4 text-xs text-ink-3">
                      ยอดเงินคงเหลือสะสมยกมาจากงวดบัญชีเดือนก่อนหน้า
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-base text-ink whitespace-nowrap">
                      {formatLSD(openingBalance)}
                    </td>
                  </tr>

                  {/* SECTION 5: คงเหลือสุทธิยกไปสิ้นเดือน */}
                  <tr className="bg-maroon text-white">
                    <td className="py-4 px-4 font-display font-semibold text-base">
                      ยอดเงินคงเหลือสะสมยกไปสิ้นเดือน (Ending Balance)
                    </td>
                    <td className="py-4 px-4 text-xs font-mono text-white/75">
                      ยกมา ({formatLSD(openingBalance)}) {monthlyNet >= 0 ? '+' : ''}{' '}
                      {formatLSD(monthlyNet, true)}
                    </td>
                    <td className="py-4 px-4 text-right font-mono font-semibold tabular-nums text-lg sm:text-xl text-gold whitespace-nowrap border-b-4 border-double border-gold/60">
                      {formatLSD(endingBalance)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p className="mt-4 text-xs text-ink-3">
              * หมายเหตุ: เงินคงเหลือส่วนที่เป็นเงินอุดหนุนจากกองทุนเพื่อการพัฒนาพรรคการเมืองจะถูกกันสำรองไว้ใช้ตามวัตถุประสงค์โครงการที่ได้รับอนุมัติ
            </p>
          </div>
        </div>
      )}

      {/* DELETION AUDIT LOG (ADMIN ONLY) */}
      {role === 'admin' && (
        <div className="bg-surface rounded-2xl border border-bad/25 overflow-hidden">
          <div className="bg-bad-soft/60 px-6 py-4 border-b border-bad/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-surface border border-bad/25 flex items-center justify-center text-bad shrink-0">
                <History className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-base sm:text-lg font-semibold text-ink">
                  ประวัติการลบข้อมูล (Deletion Audit Log)
                </h3>
                <p className="text-xs text-ink-2">
                  แสดงรายการทั้งหมดที่ถูกผู้ดูแลระบบ (Admin) ลบออกจากระบบ พร้อมระบุเหตุผล วัน-เวลา และชื่อผู้ลบอย่างโปร่งใส
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-lg text-xs font-mono bg-surface text-bad border border-bad/25 self-start sm:self-auto">
              รายการที่ถูกลบทั้งหมด: <strong>{deletionLogs.length}</strong> รายการ
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line bg-raised/60 text-[12px] text-ink-3">
                  <th className="py-3 px-4 font-medium whitespace-nowrap">วัน-เวลาที่ลบ</th>
                  <th className="py-3 px-4 font-medium min-w-[230px]">รายการที่ถูกลบ &amp; ประเภท</th>
                  <th className="py-3 px-4 font-medium text-right whitespace-nowrap">จำนวนเงิน (LSD)</th>
                  <th className="py-3 px-4 font-medium min-w-[145px]">ผู้บันทึกเดิม</th>
                  <th className="py-3 px-4 font-medium min-w-[145px]">ชื่อผู้ลบ (Admin)</th>
                  <th className="py-3 px-4 font-medium min-w-[250px]">เหตุผลในการลบ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-xs sm:text-sm">
                {deletionLogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-ink-3 text-xs">
                      ยังไม่มีประวัติการลบข้อมูลในระบบ
                    </td>
                  </tr>
                ) : (
                  deletionLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-paper transition-colors">
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-bad whitespace-nowrap align-top">
                        {log.deletedAt} น.
                      </td>
                      <td className="py-3.5 px-4 min-w-[230px] align-top">
                        <div className="text-ink font-medium leading-relaxed">{log.itemSummary}</div>
                        <div className="mt-1.5">
                          <span className="inline-block px-2 py-0.5 rounded-md bg-bad-soft text-bad text-[11px] font-medium">
                            {log.itemType}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-ink-2 whitespace-nowrap align-top">
                        {formatLSD(log.amount)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-ink-2 min-w-[145px] align-top leading-relaxed">
                        {log.originalUpdater}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-brand font-medium min-w-[145px] align-top leading-relaxed">
                        {log.deletedBy}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-ink-2 bg-bad-soft/30 min-w-[250px] align-top leading-relaxed">
                        {log.reason}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

interface FragmentGroupProps {
  indexLabel: string;
  categoryName: string;
  subtotal: number;
  items: Transaction[];
  projects: Project[];
  type: 'income' | 'expense';
}

function FragmentGroup({
  indexLabel,
  categoryName,
  subtotal,
  items,
  projects,
  type,
}: FragmentGroupProps) {
  const amountColor = type === 'income' ? 'text-good' : 'text-bad';

  return (
    <>
      <tr className="bg-paper/80">
        <td className="py-2.5 px-4 font-semibold text-ink pl-6">
          {indexLabel} {categoryName}
        </td>
        <td className="py-2.5 px-4 text-xs text-ink-3">
          {items.length > 0 ? `จำนวน ${items.length} รายการ` : 'ไม่มีรายการในเดือนนี้'}
        </td>
        <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-ink-2 whitespace-nowrap">
          {formatLSD(subtotal)}
        </td>
      </tr>

      {items.map((item) => {
        const pObj = projects.find((p) => p.id === item.projectId);
        return (
          <tr key={item.id} className="hover:bg-paper/60 transition-colors">
            <td className="py-2.5 px-4 pl-10 text-ink-2 text-[13px] align-top">
              <div className="font-medium text-ink">{item.title}</div>
              <div className="text-[11px] text-ink-3 mt-0.5 flex flex-wrap items-center gap-x-2">
                <span className="font-mono">
                  {item.date} {item.time || '00:00'} น. · {item.id}
                </span>
                <span>· ผู้อัพเดท: {item.updatedBy || 'เหรัญญิกพรรค (Admin)'}</span>
              </div>
            </td>
            <td className="py-2.5 px-4 text-[13px] text-ink-2 align-top">
              {pObj && (
                <div className="text-xs text-brand font-medium mb-0.5">
                  โครงการ {pObj.id}: {pObj.name}
                </div>
              )}
              <div>
                {type === 'income' ? 'ที่มาของเงิน: ' : 'ผู้รับเงิน/รายละเอียด: '}
                {item.party}
              </div>
            </td>
            <td
              className={`py-2.5 px-4 text-right font-mono tabular-nums text-[13px] font-medium whitespace-nowrap align-top ${amountColor}`}
            >
              {formatLSD(item.amount)}
            </td>
          </tr>
        );
      })}
    </>
  );
}
