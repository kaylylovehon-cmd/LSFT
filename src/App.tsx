import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Eye,
  KeyRound,
  Landmark,
  PieChart,
  ShieldCheck,
} from 'lucide-react';
import { BudgetTab } from './components/BudgetTab';
import { FinanceTab } from './components/FinanceTab';
import {
  DeleteModal,
  DeleteTarget,
  ProjectDetailModal,
  ProjectModal,
  ProjectSavePayload,
  TransactionModal,
} from './components/Modals';
import {
  DEFAULT_DELETION_LOGS,
  DEFAULT_PROJECTS,
  DEFAULT_TRANSACTIONS,
  DeletionLog,
  FinanceSubTab,
  MainTab,
  Project,
  ProjectUpdateLog,
  RoleMode,
  Transaction,
  formatLSD,
  generateNextId,
  getCurrentDateStr,
  getCurrentTimeStr,
  getProjectActualSpent,
  getProjectUpdateLogs,
} from './types/transparency';

const STORAGE_KEYS = {
  projects: 'party_trans_v3_projects',
  transactions: 'party_trans_v3_tx',
  deletionLogs: 'party_trans_v3_del',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return JSON.parse(JSON.stringify(fallback)) as T;
    return JSON.parse(raw) as T;
  } catch {
    return JSON.parse(JSON.stringify(fallback)) as T;
  }
}

export default function App() {
  const [role, setRole] = useState<RoleMode>('public');
  const [adminName, setAdminName] = useState('เหรัญญิกพรรค (Admin)');
  const [mainTab, setMainTab] = useState<MainTab>('budget');
  const [financeSubTab, setFinanceSubTab] = useState<FinanceSubTab>('detailed');
  const [financeMonth, setFinanceMonth] = useState<string>('2026-11');
  const [highlightedProjectId, setHighlightedProjectId] = useState<string | null>(null);
  const [viewingProjectId, setViewingProjectId] = useState<string | null>(null);

  const [projects, setProjects] = useState<Project[]>(() =>
    loadFromStorage(STORAGE_KEYS.projects, DEFAULT_PROJECTS)
  );
  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    loadFromStorage(STORAGE_KEYS.transactions, DEFAULT_TRANSACTIONS)
  );
  const [deletionLogs, setDeletionLogs] = useState<DeletionLog[]>(() =>
    loadFromStorage(STORAGE_KEYS.deletionLogs, DEFAULT_DELETION_LOGS)
  );

  // Modal states
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  // Toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.projects, JSON.stringify(projects));
      localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
      localStorage.setItem(STORAGE_KEYS.deletionLogs, JSON.stringify(deletionLogs));
    } catch {
      // Ignore storage quota errors
    }
  }, [projects, transactions, deletionLogs]);

  const handleResetDemoData = () => {
    setProjects(JSON.parse(JSON.stringify(DEFAULT_PROJECTS)) as Project[]);
    setTransactions(JSON.parse(JSON.stringify(DEFAULT_TRANSACTIONS)) as Transaction[]);
    setDeletionLogs(JSON.parse(JSON.stringify(DEFAULT_DELETION_LOGS)) as DeletionLog[]);
    setHighlightedProjectId(null);
    setViewingProjectId(null);
    setFinanceMonth('2026-11');
    showToast('รีเซ็ตข้อมูลตัวอย่างเริ่มต้นเรียบร้อยแล้ว');
  };

  const handleHighlightProject = (projectId: string) => {
    setHighlightedProjectId((prev) => (prev === projectId ? null : projectId));
  };

  const handleOpenProjectModal = (projectId?: string) => {
    setEditingProjectId(projectId ?? null);
    setProjectModalOpen(true);
  };

  const handleSaveProject = (payload: ProjectSavePayload, existingId?: string) => {
    const updaterName = payload.updatedBy || 'ผู้ดูแลระบบ (Admin)';
    setAdminName(updaterName);

    if (existingId) {
      const existingProj = projects.find((p) => p.id === existingId);
      if (existingProj) {
        const currentSpent = getProjectActualSpent(transactions, existingId);
        const nextBudget = Number(existingProj.budget) + Number(payload.budgetAdded);
        const nextSpentTotal = currentSpent + Number(payload.spentAdded);
        const nextRemaining = nextBudget - nextSpentTotal;

        const prevLogs = getProjectUpdateLogs(existingProj, currentSpent);
        const nextLogId = generateNextId(
          'LOG',
          prevLogs.map((l) => l.id),
          3
        );

        const newLog: ProjectUpdateLog = {
          id: nextLogId,
          date: payload.updatedDate,
          time: payload.updatedTime,
          updatedBy: updaterName,
          note: payload.description,
          status: payload.status,
          progress: payload.progress,
          budgetAdded: Number(payload.budgetAdded),
          spentAdded: Number(payload.spentAdded),
          budgetAfter: nextBudget,
          spentTotalAfter: nextSpentTotal,
          remainingAfter: nextRemaining,
        };

        setProjects((prev) =>
          prev.map((p) =>
            p.id === existingId
              ? {
                  ...p,
                  name: payload.name,
                  category: payload.category,
                  status: payload.status,
                  budget: nextBudget,
                  progress: payload.progress,
                  updatedDate: payload.updatedDate,
                  updatedTime: payload.updatedTime,
                  updatedBy: updaterName,
                  description: payload.description,
                  updateLogs: [newLog, ...prevLogs],
                }
              : p
          )
        );

        if (payload.spentAdded > 0) {
          const nextTxId = generateNextId(
            'TX',
            transactions.map((t) => t.id),
            3
          );
          const linkedTx: Transaction = {
            id: nextTxId,
            date: payload.updatedDate,
            time: payload.updatedTime,
            type: 'expense',
            title: `[อัพเดท ${existingId}] ${payload.description}`,
            category: 'ค่าใช้จ่ายอื่นๆ',
            projectId: existingId,
            party: `เบิกจ่ายตามบันทึกอัพเดทโครงการ (${payload.name})`,
            amount: Number(payload.spentAdded),
            updatedBy: updaterName,
          };
          setTransactions((prev) => [...prev, linkedTx]);
          if (/^\d{4}-\d{2}/.test(payload.updatedDate)) {
            setFinanceMonth(payload.updatedDate.slice(0, 7));
          }
        }

        showToast(`อัพเดทโครงการ ${existingId} และบันทึก ${nextLogId} โดย ${updaterName} เรียบร้อยแล้ว`);
      }
    } else {
      const nextId = generateNextId(
        'PRJ',
        projects.map((p) => p.id),
        2
      );
      const initialBudget = Number(payload.budgetAdded);
      const initialSpent = Number(payload.spentAdded);
      const initialRemaining = initialBudget - initialSpent;

      const initialLog: ProjectUpdateLog = {
        id: 'LOG-001',
        date: payload.updatedDate,
        time: payload.updatedTime,
        updatedBy: updaterName,
        note: payload.description,
        status: payload.status,
        progress: payload.progress,
        budgetAdded: initialBudget,
        spentAdded: initialSpent,
        budgetAfter: initialBudget,
        spentTotalAfter: initialSpent,
        remainingAfter: initialRemaining,
      };

      setProjects((prev) => [
        ...prev,
        {
          id: nextId,
          name: payload.name,
          category: payload.category,
          status: payload.status,
          budget: initialBudget,
          progress: payload.progress,
          updatedDate: payload.updatedDate,
          updatedTime: payload.updatedTime,
          updatedBy: updaterName,
          description: payload.description,
          updateLogs: [initialLog],
        },
      ]);

      if (initialSpent > 0) {
        const nextTxId = generateNextId(
          'TX',
          transactions.map((t) => t.id),
          3
        );
        const linkedTx: Transaction = {
          id: nextTxId,
          date: payload.updatedDate,
          time: payload.updatedTime,
          type: 'expense',
          title: `[ตั้งต้น ${nextId}] ${payload.description}`,
          category: 'ค่าใช้จ่ายอื่นๆ',
          projectId: nextId,
          party: `เบิกจ่ายเริ่มต้นโครงการ (${payload.name})`,
          amount: initialSpent,
          updatedBy: updaterName,
        };
        setTransactions((prev) => [...prev, linkedTx]);
        if (/^\d{4}-\d{2}/.test(payload.updatedDate)) {
          setFinanceMonth(payload.updatedDate.slice(0, 7));
        }
      }

      showToast(`เพิ่มโครงการใหม่ ${nextId} โดย ${updaterName} เรียบร้อยแล้ว`);
    }

    setProjectModalOpen(false);
    setEditingProjectId(null);
  };

  const handleSaveTransaction = (txData: Omit<Transaction, 'id'>) => {
    const updaterName = txData.updatedBy || 'ผู้ดูแลระบบ (Admin)';
    setAdminName(updaterName);

    const nextId = generateNextId(
      'TX',
      transactions.map((t) => t.id),
      3
    );
    const newTx: Transaction = { ...txData, id: nextId };

    setTransactions((prev) => [...prev, newTx]);

    if (/^\d{4}-\d{2}/.test(txData.date)) {
      setFinanceMonth(txData.date.slice(0, 7));
    }

    let toastMsg =
      txData.type === 'income'
        ? `บันทึกรายได้โดย ${updaterName} เรียบร้อยแล้ว`
        : `บันทึกค่าใช้จ่ายโดย ${updaterName} เรียบร้อยแล้ว`;

    if (
      txData.type === 'expense' &&
      txData.category === 'เพิ่มงบประมาณโครงการ' &&
      txData.projectId
    ) {
      const targetProj = projects.find((p) => p.id === txData.projectId);
      if (targetProj) {
        const currentSpent = getProjectActualSpent(transactions, targetProj.id);
        const newBudget = Number(targetProj.budget) + Number(txData.amount);
        const prevLogs = getProjectUpdateLogs(targetProj, currentSpent);
        const nextLogId = generateNextId(
          'LOG',
          prevLogs.map((l) => l.id),
          3
        );
        const budgetLogNote = `จัดสรรงบประมาณเพิ่มเติมจากงบการเงิน (${nextId}): ${txData.title}`;
        const budgetLog: ProjectUpdateLog = {
          id: nextLogId,
          date: txData.date,
          time: txData.time,
          updatedBy: updaterName,
          note: budgetLogNote,
          status: targetProj.status,
          progress: targetProj.progress,
          budgetAdded: Number(txData.amount),
          spentAdded: 0,
          budgetAfter: newBudget,
          spentTotalAfter: currentSpent,
          remainingAfter: newBudget - currentSpent,
        };

        setProjects((prev) =>
          prev.map((p) =>
            p.id === txData.projectId
              ? {
                  ...p,
                  budget: newBudget,
                  updatedDate: txData.date,
                  updatedTime: txData.time,
                  updatedBy: updaterName,
                  description: budgetLogNote,
                  updateLogs: [budgetLog, ...prevLogs],
                }
              : p
          )
        );
        toastMsg = `เพิ่มงบ ${formatLSD(txData.amount)} เข้าโครงการ "${
          targetProj.name
        }" เรียบร้อยแล้ว`;
      }
    }

    setTxModalOpen(false);
    showToast(toastMsg);
  };

  const handleOpenDeleteProject = (projectId: string) => {
    if (role !== 'admin') return;
    const proj = projects.find((p) => p.id === projectId);
    if (!proj) return;
    setDeleteTarget({
      type: 'project',
      id: proj.id,
      title: `${proj.id}: ${proj.name}`,
      meta: `งบประมาณโครงการ: ${formatLSD(proj.budget)} | ความคืบหน้า: ${proj.progress}%`,
    });
  };

  const handleOpenDeleteTransaction = (txId: string) => {
    if (role !== 'admin') return;
    const tx = transactions.find((t) => t.id === txId);
    if (!tx) return;
    setDeleteTarget({
      type: 'transaction',
      id: tx.id,
      title: `${tx.id}: ${tx.title}`,
      meta: `หมวดหมู่: ${tx.category} | จำนวนเงิน: ${formatLSD(tx.amount)}`,
    });
  };

  const handleConfirmDelete = (deletedBy: string, reason: string) => {
    if (role !== 'admin' || !deleteTarget) return;

    const finalAdminName = deletedBy || 'ผู้ดูแลระบบ (Admin)';
    setAdminName(finalAdminName);

    const deletedTimestamp = `${getCurrentDateStr()} ${getCurrentTimeStr()}`;
    const nextDelId = generateNextId(
      'DEL',
      deletionLogs.map((d) => d.id),
      3
    );

    if (deleteTarget.type === 'transaction') {
      const tx = transactions.find((t) => t.id === deleteTarget.id);
      if (tx) {
        if (
          tx.type === 'expense' &&
          tx.category === 'เพิ่มงบประมาณโครงการ' &&
          tx.projectId
        ) {
          setProjects((prev) =>
            prev.map((p) =>
              p.id === tx.projectId
                ? { ...p, budget: Math.max(0, Number(p.budget) - Number(tx.amount)) }
                : p
            )
          );
        }

        const newLog: DeletionLog = {
          id: nextDelId,
          deletedAt: deletedTimestamp,
          itemType: `งบการเงิน (${tx.category})`,
          itemSummary: `${tx.id}: ${tx.title}`,
          amount: Number(tx.amount),
          originalUpdater: tx.updatedBy || 'ไม่ระบุ',
          deletedBy: finalAdminName,
          reason,
        };

        setDeletionLogs((prev) => [newLog, ...prev]);
        setTransactions((prev) => prev.filter((t) => t.id !== tx.id));
      }
    } else if (deleteTarget.type === 'project') {
      const proj = projects.find((p) => p.id === deleteTarget.id);
      if (proj) {
        const newLog: DeletionLog = {
          id: nextDelId,
          deletedAt: deletedTimestamp,
          itemType: 'โครงการงบประมาณ',
          itemSummary: `${proj.id}: ${proj.name}`,
          amount: Number(proj.budget),
          originalUpdater: proj.updatedBy || 'ไม่ระบุ',
          deletedBy: finalAdminName,
          reason,
        };

        setDeletionLogs((prev) => [newLog, ...prev]);
        setProjects((prev) => prev.filter((p) => p.id !== proj.id));
        if (viewingProjectId === proj.id) {
          setViewingProjectId(null);
        }
      }
    }

    setDeleteTarget(null);
    showToast('ลบข้อมูลและบันทึกประวัติการลบพร้อมเหตุผลเรียบร้อยแล้ว');
  };

  const editingProject = editingProjectId
    ? projects.find((p) => p.id === editingProjectId) ?? null
    : null;

  const viewingProject = viewingProjectId
    ? projects.find((p) => p.id === viewingProjectId) ?? null
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur-md border-b border-line no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between gap-4 py-3.5">
            {/* Party Crest & Title */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-brand flex items-center justify-center text-white shrink-0 shadow-sm">
                <Landmark className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <span className="block font-display text-[16px] font-semibold tracking-tight text-ink truncate">
                  พรรคก้าวหน้าพัฒนาชาติ
                </span>
                <span className="block text-[12px] text-ink-3 truncate">
                  ความโปร่งใส · งบประมาณปี 2569
                </span>
              </div>
            </div>

            {/* Role Mode Switcher */}
            <div className="flex items-center gap-1 bg-raised p-1 rounded-lg border border-line shrink-0">
              <button
                type="button"
                onClick={() => setRole('public')}
                className={
                  role === 'public'
                    ? 'press flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs sm:text-[13px] font-medium bg-surface text-ink shadow-xs border border-line cursor-pointer whitespace-nowrap shrink-0'
                    : 'press flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs sm:text-[13px] font-medium text-ink-2 hover:text-ink cursor-pointer whitespace-nowrap shrink-0'
                }
              >
                <Eye className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>ผู้ชมทั่วไป</span>
              </button>
              <button
                type="button"
                onClick={() => setRole('admin')}
                className={
                  role === 'admin'
                    ? 'press flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs sm:text-[13px] font-medium bg-brand text-white shadow-xs cursor-pointer whitespace-nowrap shrink-0'
                    : 'press flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs sm:text-[13px] font-medium text-ink-2 hover:text-ink cursor-pointer whitespace-nowrap shrink-0'
                }
              >
                <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>ผู้ดูแลระบบ (Admin)</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Deep Maroon Editorial Page Banner */}
      <div className="bg-maroon text-white border-b border-line no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <div className="flex flex-wrap items-center gap-2 text-xs text-gold font-medium tracking-wide">
            <span>ศูนย์เปิดเผยข้อมูลการเงินและงบประมาณ</span>
            <span aria-hidden="true">·</span>
            <span className="text-white/70">เงินอุดหนุนรัฐ 100% + ภาษีประจำปี &amp; ดอกเบี้ยเงินกู้</span>
          </div>
          <h1 className="mt-2 font-display text-2xl sm:text-[32px] leading-snug font-semibold text-white">
            ความโปร่งใสทางการเงินและงบประมาณโครงการ
          </h1>
          <p className="mt-2 max-w-3xl text-[14px] sm:text-[15px] text-white/75 leading-relaxed">
            เปิดเผยยอดงบประมาณที่ได้รับจัดสรรจากรัฐ ยอดเบิกจ่ายจริง รายรับ-รายจ่ายทุกธุรกรรม พร้อมประวัติการอัปเดตและประวัติการลบอย่างตรวจสอบได้
          </p>
        </div>
      </div>

      {/* Admin Mode Banner */}
      {role === 'admin' && (
        <div className="bg-brand-soft border-b border-brand/20 py-2.5 px-4 no-print">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2 text-brand-deep">
              <KeyRound className="w-4 h-4 text-brand shrink-0" />
              <span>
                คุณกำลังใช้งานใน <strong>โหมดผู้ดูแลระบบ (Admin)</strong> — บันทึกวัน เวลา ชื่อผู้อัปเดต และประวัติการลบทุกครั้ง
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2 bg-surface px-3 py-1 rounded-lg border border-line-strong">
                <span className="text-xs text-ink-3">ชื่อผู้ใช้งาน Admin ปัจจุบัน:</span>
                <input
                  type="text"
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  onBlur={() => {
                    if (!adminName.trim()) setAdminName('ผู้ดูแลระบบ (Admin)');
                  }}
                  className="bg-transparent text-xs font-semibold text-brand-deep focus:outline-none w-44 border-b border-brand/30"
                />
              </div>
              <button
                type="button"
                onClick={handleResetDemoData}
                className="text-xs font-medium text-brand-deep hover:text-brand underline transition-colors cursor-pointer"
              >
                รีเซ็ตข้อมูลตัวอย่าง
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {/* 2 Main Navigation Tabs (No horizontal scrollbar) */}
        <nav className="mb-8 flex flex-wrap gap-x-7 gap-y-2 border-b border-line no-print" aria-label="Main Tabs">
          <button
            type="button"
            onClick={() => setMainTab('budget')}
            className={
              mainTab === 'budget'
                ? '-mb-px shrink-0 inline-flex items-center gap-2 border-b-2 border-brand pb-3 text-[15px] font-semibold text-ink transition-colors cursor-pointer whitespace-nowrap'
                : '-mb-px shrink-0 inline-flex items-center gap-2 border-b-2 border-transparent pb-3 text-[15px] font-medium text-ink-3 hover:text-ink transition-colors cursor-pointer whitespace-nowrap'
            }
          >
            <PieChart className="w-4 h-4 text-brand" />
            <span>งบประมาณ &amp; ความคืบหน้าโครงการ</span>
          </button>
          <button
            type="button"
            onClick={() => setMainTab('finance')}
            className={
              mainTab === 'finance'
                ? '-mb-px shrink-0 inline-flex items-center gap-2 border-b-2 border-brand pb-3 text-[15px] font-semibold text-ink transition-colors cursor-pointer whitespace-nowrap'
                : '-mb-px shrink-0 inline-flex items-center gap-2 border-b-2 border-transparent pb-3 text-[15px] font-medium text-ink-3 hover:text-ink transition-colors cursor-pointer whitespace-nowrap'
            }
          >
            <Coins className="w-4 h-4 text-brand" />
            <span>งบการเงิน</span>
          </button>
        </nav>

        {mainTab === 'budget' ? (
          <BudgetTab
            role={role}
            projects={projects}
            transactions={transactions}
            highlightedProjectId={highlightedProjectId}
            onHighlightProject={handleHighlightProject}
            onViewProject={(id) => setViewingProjectId(id)}
            onOpenProjectModal={handleOpenProjectModal}
            onOpenDeleteProject={handleOpenDeleteProject}
          />
        ) : (
          <FinanceTab
            role={role}
            projects={projects}
            transactions={transactions}
            deletionLogs={deletionLogs}
            financeSubTab={financeSubTab}
            financeMonth={financeMonth}
            onChangeSubTab={setFinanceSubTab}
            onChangeMonth={setFinanceMonth}
            onOpenTransactionModal={() => setTxModalOpen(true)}
            onOpenDeleteTransaction={handleOpenDeleteTransaction}
          />
        )}
      </main>

      {/* Deep Maroon Editorial Footer */}
      <footer className="bg-maroon text-white/80 py-8 px-4 sm:px-6 mt-14 no-print">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[13px]">
          <div>
            <div className="font-display font-semibold text-white text-[15px]">
              พรรคก้าวหน้าพัฒนาชาติ
            </div>
            <p className="mt-1 text-white/60">
              © 2569 ระบบเปิดเผยข้อมูลการเงินและงบประมาณพรรคการเมือง · ทุกการเปลี่ยนแปลง เริ่มต้นที่ความโปร่งใส
            </p>
          </div>
          <div className="flex items-center gap-4 text-white/70">
            <span>
              สกุลเงินอ้างอิง: <strong className="font-mono text-gold">LSD</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>อัปเดตข้อมูลเรียลไทม์</span>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <ProjectDetailModal
        project={viewingProject}
        transactions={transactions}
        actualSpent={
          viewingProject ? getProjectActualSpent(transactions, viewingProject.id) : 0
        }
        isAdmin={role === 'admin'}
        onClose={() => setViewingProjectId(null)}
        onEdit={(id) => handleOpenProjectModal(id)}
      />

      <ProjectModal
        isOpen={projectModalOpen}
        editingProject={editingProject}
        editingActualSpent={
          editingProject ? getProjectActualSpent(transactions, editingProject.id) : 0
        }
        adminName={adminName}
        onClose={() => {
          setProjectModalOpen(false);
          setEditingProjectId(null);
        }}
        onSave={handleSaveProject}
      />

      <TransactionModal
        isOpen={txModalOpen}
        projects={projects}
        adminName={adminName}
        onClose={() => setTxModalOpen(false)}
        onSave={handleSaveTransaction}
      />

      <DeleteModal
        target={deleteTarget}
        adminName={adminName}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-maroon border border-gold/40 text-white px-4 py-3 rounded-xl shadow-lg text-sm">
          <CheckCircle2 className="w-4 h-4 text-gold shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
