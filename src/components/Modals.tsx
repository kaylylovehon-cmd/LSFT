import { FormEvent, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  Clock,
  Info,
  RefreshCw,
  UserCheck,
  X,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PROJECT_CATEGORIES,
  PROJECT_STATUS_LABELS,
  Project,
  ProjectStatus,
  Transaction,
  TransactionType,
  formatLSD,
  getCurrentDateStr,
  getCurrentTimeStr,
} from '../types/transparency';

/* =================================================================== */
/* MODAL 1: ADD / UPDATE PROJECT (ADMIN)                               */
/* =================================================================== */
export interface ProjectSavePayload {
  name: string;
  category: string;
  status: ProjectStatus;
  progress: number;
  budgetAdded: number;
  spentAdded: number;
  description: string;
  updatedDate: string;
  updatedTime: string;
  updatedBy: string;
}

interface ProjectModalProps {
  isOpen: boolean;
  editingProject: Project | null;
  editingActualSpent: number;
  adminName: string;
  onClose: () => void;
  onSave: (payload: ProjectSavePayload, existingId?: string) => void;
}

export function ProjectModal({
  isOpen,
  editingProject,
  editingActualSpent,
  adminName,
  onClose,
  onSave,
}: ProjectModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>(PROJECT_CATEGORIES[0]);
  const [status, setStatus] = useState<ProjectStatus>('approved');
  const [budgetInput, setBudgetInput] = useState('');
  const [spentInput, setSpentInput] = useState('');
  const [progress, setProgress] = useState('0');
  const [updateNote, setUpdateNote] = useState('');
  const [updatedDate, setUpdatedDate] = useState(getCurrentDateStr());
  const [updatedTime, setUpdatedTime] = useState(getCurrentTimeStr());
  const [updatedBy, setUpdatedBy] = useState(adminName);

  useEffect(() => {
    if (!isOpen) return;
    if (editingProject) {
      setName(editingProject.name);
      setCategory(editingProject.category);
      setStatus(editingProject.status);
      setBudgetInput('');
      setSpentInput('');
      setProgress(String(editingProject.progress));
      setUpdateNote('');
    } else {
      setName('');
      setCategory(PROJECT_CATEGORIES[0]);
      setStatus('approved');
      setBudgetInput('');
      setSpentInput('');
      setProgress('0');
      setUpdateNote('');
    }
    setUpdatedDate(getCurrentDateStr());
    setUpdatedTime(getCurrentTimeStr());
    setUpdatedBy(adminName);
  }, [isOpen, editingProject, adminName]);

  if (!isOpen) return null;

  const baseBudget = editingProject ? Number(editingProject.budget) : 0;
  const baseSpent = editingProject ? Number(editingActualSpent) : 0;
  const parsedAddBudget = Math.max(0, Number(budgetInput) || 0);
  const parsedAddSpent = Math.max(0, Number(spentInput) || 0);

  const previewBudget = baseBudget + parsedAddBudget;
  const previewSpent = baseSpent + parsedAddSpent;
  const previewRemaining = previewBudget - previewSpent;
  const previewIsOver = previewRemaining < 0;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    let finalDescription = updateNote.trim();
    if (!finalDescription) {
      const parts: string[] = [];
      if (parsedAddBudget > 0) {
        parts.push(`เพิ่มงบโครงการตั้งไว้ +${formatLSD(parsedAddBudget)}`);
      }
      if (parsedAddSpent > 0) {
        parts.push(`บันทึกใช้จ่ายจริงเพิ่ม +${formatLSD(parsedAddSpent)}`);
      }
      parts.push(
        `สถานะ "${PROJECT_STATUS_LABELS[status]}" (ความคืบหน้า ${Number(progress)}%)`
      );
      finalDescription = `อัพเดทโครงการ: ${parts.join(' · ')}`;
    }

    onSave(
      {
        name: name.trim(),
        category,
        status,
        progress: Number(progress),
        budgetAdded: parsedAddBudget,
        spentAdded: parsedAddSpent,
        description: finalDescription,
        updatedDate,
        updatedTime,
        updatedBy: updatedBy.trim(),
      },
      editingProject?.id
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 backdrop-blur-xs p-4">
      <div className="bg-surface border border-line-strong rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-line flex items-center justify-between sticky top-0 bg-surface z-10">
          <div className="flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-brand shrink-0" />
            <h3 className="font-display text-lg font-semibold text-ink">
              {editingProject
                ? `อัพเดทโครงการ (${editingProject.id})`
                : 'เพิ่มโครงการใหม่ (งบประมาณจากรัฐ)'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-ink-3 hover:text-ink p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink-2 mb-1.5">
              ชื่อโครงการ *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="เช่น โครงการอบรมให้ความรู้ประชาธิปไตยแก่ประชาชน"
              className="w-full bg-paper border border-line-strong focus:border-brand rounded-xl px-3.5 py-2.5 text-sm text-ink focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-ink-2 mb-1.5">
                หมวดหมู่โครงการ *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-paper border border-line-strong focus:border-brand rounded-xl px-3.5 py-2.5 text-sm text-ink focus:outline-none"
              >
                {PROJECT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-2 mb-1.5">
                สถานะโครงการ *
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="w-full bg-paper border border-line-strong focus:border-brand rounded-xl px-3.5 py-2.5 text-sm text-ink focus:outline-none"
              >
                <option value="approved">อนุมัติแล้ว</option>
                <option value="in_progress">กำลังดำเนินการ</option>
                <option value="completed">เสร็จสิ้น</option>
              </select>
            </div>
          </div>

          {/* Budget & Actual Spent Auto-Calculation Section */}
          <div className="bg-paper rounded-xl border border-line p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5 text-brand" />
                <span>
                  {editingProject
                    ? 'เพิ่มงบโครงการตั้งไว้ & ยอดใช้จ่ายจริง (หักลบอัตโนมัติ)'
                    : 'งบโครงการตั้งไว้ & ยอดใช้จ่ายจริงเริ่มต้น (หักลบอัตโนมัติ)'}
                </span>
              </div>
              {editingProject && (
                <span className="text-[11px] text-ink-3">กรอกเฉพาะยอดที่ต้องการเพิ่ม</span>
              )}
            </div>

            {editingProject && (
              <div className="grid grid-cols-3 gap-2 text-xs bg-surface p-2.5 rounded-lg border border-line">
                <div>
                  <span className="text-[11px] text-ink-3 block">งบตั้งไว้เดิม</span>
                  <span className="font-mono font-semibold text-ink tabular-nums">
                    {formatLSD(baseBudget)}
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-ink-3 block">ใช้จ่ายจริงเดิม</span>
                  <span className="font-mono font-semibold text-brand tabular-nums">
                    {formatLSD(baseSpent)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-ink-3 block">คงเหลือเดิม</span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      baseBudget - baseSpent < 0 ? 'text-bad' : 'text-good'
                    }`}
                  >
                    {formatLSD(baseBudget - baseSpent)}
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-ink-2 mb-1.5">
                  {editingProject
                    ? 'เพิ่มงบโครงการตั้งไว้ (+ LSD)'
                    : 'งบโครงการตั้งไว้ (LSD) *'}
                </label>
                <input
                  type="number"
                  min={editingProject ? '0' : '1'}
                  step="any"
                  required={!editingProject}
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(e.target.value)}
                  placeholder={editingProject ? '0.00' : '500000'}
                  className="w-full bg-surface border border-line-strong focus:border-brand rounded-xl px-3.5 py-2 text-sm font-mono text-ink focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-2 mb-1.5">
                  {editingProject
                    ? 'เพิ่มใช้จ่ายจริงแล้ว (+ LSD)'
                    : 'ใช้จ่ายจริงแล้วเริ่มต้น (LSD)'}
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={spentInput}
                  onChange={(e) => setSpentInput(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-surface border border-line-strong focus:border-brand rounded-xl px-3.5 py-2 text-sm font-mono text-ink focus:outline-none"
                />
              </div>
            </div>

            {/* Live Auto-Subtracted Result */}
            <div className="bg-raised/70 rounded-lg p-3 border border-line grid grid-cols-3 gap-2 text-xs">
              <div>
                <span className="text-[11px] text-ink-3 block">งบโครงการตั้งไว้รวม</span>
                <span className="font-mono font-semibold text-ink tabular-nums">
                  {formatLSD(previewBudget)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-ink-3 block">ใช้จ่ายจริงแล้วรวม</span>
                <span className="font-mono font-semibold text-brand tabular-nums">
                  {formatLSD(previewSpent)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-ink-3 block">
                  {previewIsOver ? 'เกินงบ (หักลบอัตโนมัติ)' : 'คงเหลือ (หักลบอัตโนมัติ)'}
                </span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    previewIsOver ? 'text-bad' : 'text-good'
                  }`}
                >
                  {previewIsOver
                    ? '+' + formatLSD(Math.abs(previewRemaining))
                    : formatLSD(previewRemaining)}
                </span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-2 mb-1.5">
              ความคืบหน้าการดำเนินงาน (%) *
            </label>
            <input
              type="number"
              min="0"
              max="100"
              required
              value={progress}
              onChange={(e) => setProgress(e.target.value)}
              className="w-full bg-paper border border-line-strong focus:border-brand rounded-xl px-3.5 py-2.5 text-sm font-mono text-ink focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-2 mb-1.5">
              {editingProject
                ? 'รายละเอียดการอัพเดท (จะสร้างเป็น Log ใหม่)'
                : 'รายละเอียดโครงการเริ่มต้น *'}
            </label>
            {editingProject && (
              <div className="mb-2 text-[11px] text-ink-3 bg-raised/50 px-3 py-2 rounded-lg border border-line">
                <span className="font-medium text-ink-2">อัพเดทก่อนหน้า:</span>{' '}
                {editingProject.description}
              </div>
            )}
            <textarea
              rows={3}
              required={!editingProject}
              value={updateNote}
              onChange={(e) => setUpdateNote(e.target.value)}
              placeholder={
                editingProject
                  ? 'ระบุความคืบหน้า กิจกรรม หรือรายละเอียดการใช้จ่ายในรอบนี้ (หากเว้นว่างระบบจะสรุปจากยอดที่บันทึกให้อัตโนมัติ)'
                  : 'อธิบายรายละเอียดกิจกรรม สถานที่ กลุ่มเป้าหมาย หรือแผนการดำเนินงาน...'
              }
              className="w-full bg-paper border border-line-strong focus:border-brand rounded-xl px-3.5 py-2.5 text-sm text-ink focus:outline-none"
            />
          </div>

          {/* Timestamp & Updater Stamp */}
          <div className="bg-raised/70 p-3.5 rounded-xl border border-line space-y-3">
            <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-brand" />
              <span>ข้อมูลผู้อัพเดท วันที่ และเวลาสำหรับ Log ใหม่ *</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-ink-3 mb-1">
                  วันที่บันทึก *
                </label>
                <input
                  type="date"
                  required
                  value={updatedDate}
                  onChange={(e) => setUpdatedDate(e.target.value)}
                  className="w-full bg-surface border border-line-strong focus:border-brand rounded-lg px-2.5 py-2 text-xs text-ink focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-ink-3 mb-1">
                  เวลา (HH:MM) *
                </label>
                <input
                  type="time"
                  required
                  value={updatedTime}
                  onChange={(e) => setUpdatedTime(e.target.value)}
                  className="w-full bg-surface border border-line-strong focus:border-brand rounded-lg px-2.5 py-2 text-xs text-ink focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-ink-3 mb-1">
                  ชื่อผู้อัพเดท *
                </label>
                <input
                  type="text"
                  required
                  value={updatedBy}
                  onChange={(e) => setUpdatedBy(e.target.value)}
                  className="w-full bg-surface border border-line-strong focus:border-brand rounded-lg px-2.5 py-2 text-xs text-ink focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm text-ink-2 hover:text-ink cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="press px-5 py-2 rounded-lg bg-brand hover:bg-brand-deep text-white font-medium text-sm transition-colors cursor-pointer"
            >
              {editingProject ? 'บันทึกอัพเดทโครงการ (เพิ่ม Log)' : 'บันทึกโครงการ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* =================================================================== */
/* MODAL 2: ADD TRANSACTION (ADMIN)                                    */
/* =================================================================== */
interface TransactionModalProps {
  isOpen: boolean;
  projects: Project[];
  adminName: string;
  onClose: () => void;
  onSave: (txData: Omit<Transaction, 'id'>) => void;
}

export function TransactionModal({
  isOpen,
  projects,
  adminName,
  onClose,
  onSave,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>('income');
  const [category, setCategory] = useState<string>(INCOME_CATEGORIES[0].name);
  const [amount, setAmount] = useState('');
  const [projectId, setProjectId] = useState('');
  const [title, setTitle] = useState('');
  const [party, setParty] = useState('');
  const [date, setDate] = useState(getCurrentDateStr());
  const [time, setTime] = useState(getCurrentTimeStr());
  const [updatedBy, setUpdatedBy] = useState(adminName);

  useEffect(() => {
    if (!isOpen) return;
    setType('income');
    setCategory(INCOME_CATEGORIES[0].name);
    setAmount('');
    setProjectId('');
    setTitle('');
    setParty('');
    setDate(getCurrentDateStr());
    setTime(getCurrentTimeStr());
    setUpdatedBy(adminName);
  }, [isOpen, adminName]);

  if (!isOpen) return null;

  const isAddingProjectBudget =
    type === 'expense' && category === 'เพิ่มงบประมาณโครงการ';

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const nextCat =
      nextType === 'income' ? INCOME_CATEGORIES[0].name : EXPENSE_CATEGORIES[0].name;
    setCategory(nextCat);
    if (
      nextType === 'expense' &&
      nextCat === 'เพิ่มงบประมาณโครงการ' &&
      !projectId &&
      projects.length > 0
    ) {
      setProjectId(projects[0].id);
    }
  };

  const handleCategoryChange = (nextCat: string) => {
    setCategory(nextCat);
    if (
      type === 'expense' &&
      nextCat === 'เพิ่มงบประมาณโครงการ' &&
      !projectId &&
      projects.length > 0
    ) {
      setProjectId(projects[0].id);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave({
      date,
      time,
      type,
      title: title.trim(),
      category,
      projectId,
      party: party.trim(),
      amount: Number(amount),
      updatedBy: updatedBy.trim(),
    });
  };

  const categoryOptions =
    type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 backdrop-blur-xs p-4">
      <div className="bg-surface border border-line-strong rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-line flex items-center justify-between sticky top-0 bg-surface z-10">
          <h3 className="font-display text-lg font-semibold text-ink">
            บันทึกรายรับ - รายจ่ายใหม่
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-ink-3 hover:text-ink p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Type Selector */}
          <div className="grid grid-cols-2 gap-3">
            <label className="cursor-pointer">
              <input
                type="radio"
                name="tx-type"
                value="income"
                checked={type === 'income'}
                onChange={() => handleTypeChange('income')}
                className="peer sr-only"
              />
              <div className="text-center py-2.5 px-3 rounded-xl border border-line-strong bg-paper text-ink-2 peer-checked:border-good peer-checked:bg-good-soft peer-checked:text-good font-semibold text-sm transition-all">
                + รายได้ (Income)
              </div>
            </label>
            <label className="cursor-pointer">
              <input
                type="radio"
                name="tx-type"
                value="expense"
                checked={type === 'expense'}
                onChange={() => handleTypeChange('expense')}
                className="peer sr-only"
              />
              <div className="text-center py-2.5 px-3 rounded-xl border border-line-strong bg-paper text-ink-2 peer-checked:border-bad peer-checked:bg-bad-soft peer-checked:text-bad font-semibold text-sm transition-all">
                - ค่าใช้จ่าย (Expense)
              </div>
            </label>
          </div>

          {/* Category & Amount */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-ink-2 mb-1.5">
                หมวดหมู่บัญชี *
              </label>
              <select
                required
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full bg-paper border border-line-strong focus:border-brand rounded-xl px-3.5 py-2.5 text-sm text-ink focus:outline-none"
              >
                {categoryOptions.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-ink-2 mb-1.5">
                จำนวนเงิน (LSD) *
              </label>
              <input
                type="number"
                min="0.01"
                step="any"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="50000"
                className="w-full bg-paper border border-line-strong focus:border-brand rounded-xl px-3.5 py-2.5 text-sm font-mono text-ink focus:outline-none"
              />
            </div>
          </div>

          {/* Project Selection Box */}
          <div
            className={`bg-raised/60 p-3.5 rounded-xl border ${
              isAddingProjectBudget ? 'border-brand/40 bg-brand-soft/40' : 'border-line'
            }`}
          >
            <label className="block text-xs font-medium text-ink-2 mb-1.5">
              {isAddingProjectBudget ? (
                <>
                  เลือกโครงการที่สร้างไว้เพื่อเพิ่มงบประมาณ{' '}
                  <span className="text-bad">* (บังคับเลือก)</span>
                </>
              ) : (
                'โครงการที่เกี่ยวข้อง (ถ้ามี)'
              )}
            </label>
            <select
              required={isAddingProjectBudget}
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full bg-surface border border-line-strong focus:border-brand rounded-xl px-3.5 py-2.5 text-sm text-ink focus:outline-none"
            >
              <option value="">-- ไม่ระบุโครงการ / รายการทั่วไป --</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.id}: {p.name} (งบปัจจุบัน: {formatLSD(p.budget)})
                </option>
              ))}
            </select>
            {isAddingProjectBudget && (
              <p className="text-[11px] text-brand-deep mt-1.5 flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-brand shrink-0" />
                <span>
                  ระบบจะนำยอดเงินนี้ไป <strong>บวกเพิ่มในงบประมาณของโครงการที่เลือก</strong> ในแท็บที่ 1 ทันที
                </span>
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-2 mb-1.5">
              ชื่อรายการและรายละเอียด *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="เช่น รับเงินอุดหนุนจากรัฐ 100%, รับดอกเบี้ยเงินกู้ หรือ จัดสรรงบเพิ่มให้โครงการ..."
              className="w-full bg-paper border border-line-strong focus:border-brand rounded-xl px-3.5 py-2.5 text-sm text-ink focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-2 mb-1.5">
              {type === 'income'
                ? 'ที่มาของเงิน (Source of Funds) *'
                : 'ผู้รับเงิน / คู่ค้า / หน่วยงานที่จ่ายให้ *'}
            </label>
            <input
              type="text"
              required
              value={party}
              onChange={(e) => setParty(e.target.value)}
              placeholder="เช่น สำนักงาน กกต. (งบรัฐ 100%), เงินอุดหนุนภาษีประจำปี, ดอกเบี้ยเงินกู้"
              className="w-full bg-paper border border-line-strong focus:border-brand rounded-xl px-3.5 py-2.5 text-sm text-ink focus:outline-none"
            />
          </div>

          {/* Timestamp & Updater Stamp */}
          <div className="bg-raised/70 p-3.5 rounded-xl border border-line space-y-3">
            <div className="text-xs font-semibold text-ink flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-brand" />
              <span>ข้อมูลบันทึกวัน เวลา และชื่อผู้อัปเดต (บังคับระบุทุกครั้ง)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-ink-3 mb-1">
                  วันที่บันทึก *
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-surface border border-line-strong focus:border-brand rounded-lg px-2.5 py-2 text-xs text-ink focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-ink-3 mb-1">
                  เวลา (HH:MM) *
                </label>
                <input
                  type="time"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full bg-surface border border-line-strong focus:border-brand rounded-lg px-2.5 py-2 text-xs text-ink focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-ink-3 mb-1">
                  ชื่อผู้อัปเดต *
                </label>
                <input
                  type="text"
                  required
                  value={updatedBy}
                  onChange={(e) => setUpdatedBy(e.target.value)}
                  className="w-full bg-surface border border-line-strong focus:border-brand rounded-lg px-2.5 py-2 text-xs text-ink focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm text-ink-2 hover:text-ink cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="press px-5 py-2 rounded-lg bg-brand hover:bg-brand-deep text-white font-medium text-sm transition-colors cursor-pointer"
            >
              บันทึกรายการ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* =================================================================== */
/* MODAL 3: DELETE CONFIRMATION WITH MANDATORY REASON (ADMIN ONLY)     */
/* =================================================================== */
export interface DeleteTarget {
  type: 'project' | 'transaction';
  id: string;
  title: string;
  meta: string;
}

interface DeleteModalProps {
  target: DeleteTarget | null;
  adminName: string;
  onClose: () => void;
  onConfirm: (deletedBy: string, reason: string) => void;
}

export function DeleteModal({
  target,
  adminName,
  onClose,
  onConfirm,
}: DeleteModalProps) {
  const [deleterName, setDeleterName] = useState(adminName);
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!target) return;
    setDeleterName(adminName);
    setReason('');
  }, [target, adminName]);

  if (!target) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    onConfirm(deleterName.trim(), reason.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 backdrop-blur-xs p-4">
      <div className="bg-surface border border-bad/35 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
        <div className="px-6 py-4 border-b border-bad/20 bg-bad-soft flex items-center justify-between">
          <div className="flex items-center gap-2 text-bad font-semibold text-base">
            <AlertTriangle className="w-5 h-5" />
            <span>ยืนยันการลบข้อมูล (บันทึกประวัติการลบ)</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-ink-3 hover:text-ink p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="bg-paper p-3.5 rounded-xl border border-line space-y-1">
            <div className="text-[11px] text-ink-3">รายการที่กำลังจะลบออกจากระบบ:</div>
            <div className="text-sm font-semibold text-ink">{target.title}</div>
            <div className="text-xs font-mono text-brand">{target.meta}</div>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-2 mb-1.5">
              ชื่อผู้ลบ (Admin) *
            </label>
            <input
              type="text"
              required
              value={deleterName}
              onChange={(e) => setDeleterName(e.target.value)}
              className="w-full bg-paper border border-line-strong focus:border-bad rounded-xl px-3.5 py-2 text-sm text-ink focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-bad mb-1.5">
              เหตุผลในการลบ (บังคับระบุเพื่อแสดงในประวัติการลบ) *
            </label>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="ระบุเหตุผลที่ชัดเจน เช่น บันทึกตัวเลขซ้ำซ้อน, ยกเลิกโครงการตามมติที่ประชุม, แก้ไขใบสำคัญจ่าย..."
              className="w-full bg-paper border border-bad/35 focus:border-bad rounded-xl px-3.5 py-2.5 text-sm text-ink focus:outline-none"
            />
          </div>

          <p className="text-[11px] text-ink-3 leading-relaxed">
            * ข้อมูลนี้จะถูกหักออกจากยอดคำนวณปัจจุบัน และถูกย้ายไปแสดงในตาราง{' '}
            <strong>&quot;ประวัติการลบข้อมูล (Deletion Audit Log)&quot;</strong> อย่างถาวรเพื่อความโปร่งใส
          </p>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm text-ink-2 hover:text-ink cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="press px-5 py-2 rounded-lg bg-bad hover:bg-brand-deep text-white font-medium text-sm transition-colors cursor-pointer"
            >
              ยืนยันการลบข้อมูล
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* =================================================================== */
/* MODAL 4: PROJECT DETAIL READER MODAL (PUBLIC + ADMIN, BLUR BACKDROP) */
/* =================================================================== */
interface ProjectDetailModalProps {
  project: Project | null;
  transactions: Transaction[];
  actualSpent: number;
  isAdmin: boolean;
  onClose: () => void;
  onEdit?: (projectId: string) => void;
}

export function ProjectDetailModal({
  project,
  transactions,
  actualSpent,
  isAdmin,
  onClose,
  onEdit,
}: ProjectDetailModalProps) {
  if (!project) return null;

  const remaining = Number(project.budget) - actualSpent;
  const isOver = actualSpent > Number(project.budget);
  const spendPct =
    project.budget > 0 ? (actualSpent / Number(project.budget)) * 100 : 0;

  let statusText = 'อนุมัติแล้ว';
  let statusClass = 'text-info bg-info-soft';
  if (isOver) {
    statusText = 'เกินงบประมาณ';
    statusClass = 'text-bad bg-bad-soft';
  } else if (project.status === 'completed') {
    statusText = 'เสร็จสิ้น';
    statusClass = 'text-good bg-good-soft';
  } else if (project.status === 'in_progress') {
    statusText = 'กำลังดำเนินการ';
    statusClass = 'text-warn bg-warn-soft';
  }

  const relatedTxs = transactions
    .filter((tx) => tx.projectId === project.id)
    .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="bg-surface border border-line-strong rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-line bg-paper flex items-start justify-between gap-4 sticky top-0 z-10">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs mb-1">
              <span className="font-mono font-semibold text-brand">{project.id}</span>
              <span aria-hidden="true" className="text-ink-3">·</span>
              <span className="text-ink-2">{project.category}</span>
              <span aria-hidden="true" className="text-ink-3">·</span>
              <span className={`px-2 py-0.5 rounded-md font-medium ${statusClass}`}>
                {statusText}
              </span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-semibold text-ink">
              {project.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="text-ink-3 hover:text-ink p-1.5 rounded-lg hover:bg-raised cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Description / Progress Notes */}
          <div>
            <div className="text-xs font-semibold text-ink-3 mb-1.5">
              รายละเอียดการดำเนินงานล่าสุด (นำเงินก้อนนี้ไปทำอะไรบ้าง)
            </div>
            <p className="text-[15px] text-ink leading-relaxed bg-paper p-4 rounded-xl border border-line">
              {project.description}
            </p>
          </div>

          {/* Financial Numbers */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-y border-line py-4">
            <div>
              <span className="text-xs text-ink-3 block mb-0.5">งบโครงการตั้งไว้</span>
              <span className="font-mono font-semibold tabular-nums text-ink text-base">
                {formatLSD(project.budget)}
              </span>
            </div>
            <div>
              <span className="text-xs text-ink-3 block mb-0.5">ใช้จ่ายจริงแล้ว</span>
              <span
                className={`font-mono font-semibold tabular-nums text-base ${
                  isOver ? 'text-bad' : 'text-brand'
                }`}
              >
                {formatLSD(actualSpent)}
              </span>
            </div>
            <div className="sm:text-right">
              <span className="text-xs text-ink-3 block mb-0.5">
                {isOver ? 'เกินงบ' : 'คงเหลือ'}
              </span>
              <span
                className={`font-mono font-semibold tabular-nums text-base ${
                  isOver ? 'text-bad' : 'text-good'
                }`}
              >
                {isOver
                  ? '+' + formatLSD(Math.abs(remaining))
                  : formatLSD(remaining)}
              </span>
            </div>
          </div>

          {/* Progress Bar */}
          <div>
            <div className="flex justify-between text-xs mb-2">
              <span className="text-ink-2">
                ความคืบหน้าโครงการ:{' '}
                <strong className="font-mono text-ink">{project.progress}%</strong>
              </span>
              <span className="text-ink-2">
                เบิกจ่ายงบ:{' '}
                <strong className={`font-mono ${isOver ? 'text-bad' : 'text-ink'}`}>
                  {spendPct.toFixed(1)}%
                </strong>
              </span>
            </div>
            <div className="w-full h-3 bg-raised rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  isOver
                    ? 'bg-bad'
                    : project.status === 'completed'
                    ? 'bg-good'
                    : 'bg-brand'
                }`}
                style={{ width: `${project.progress}%` }}
              />
            </div>
          </div>

          {/* Related Transactions */}
          <div>
            <div className="text-xs font-semibold text-ink-3 mb-2">
              รายการเบิกจ่ายและงบประมาณที่เชื่อมโยงกับโครงการนี้ ({relatedTxs.length} รายการ)
            </div>
            {relatedTxs.length === 0 ? (
              <div className="text-xs text-ink-3 bg-paper p-4 rounded-xl border border-line">
                ยังไม่มีรายการธุรกรรมที่เชื่อมโยงกับโครงการนี้
              </div>
            ) : (
              <ul className="divide-y divide-line border border-line rounded-xl overflow-hidden bg-paper">
                {relatedTxs.map((tx) => {
                  const isInc = tx.type === 'income';
                  return (
                    <li
                      key={tx.id}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-ink">{tx.title}</div>
                        <div className="text-ink-3 mt-0.5">
                          <span className="font-mono">{tx.date}</span> · {tx.category} ·{' '}
                          {tx.party}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-[11px] text-ink-2">
                          <span className="inline-flex items-center gap-1">
                            <UserCheck className="w-3 h-3 text-brand shrink-0" />
                            <span>
                              ผู้อัพเดท:{' '}
                              <strong className="font-medium text-ink">
                                {tx.updatedBy || 'เหรัญญิกพรรค (Admin)'}
                              </strong>
                            </span>
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-ink-3">
                            <Clock className="w-3 h-3 text-brand shrink-0" />
                            <span>
                              {tx.date} {tx.time || '00:00'} น.
                            </span>
                          </span>
                        </div>
                      </div>
                      <span
                        className={`font-mono font-semibold tabular-nums whitespace-nowrap ${
                          isInc ? 'text-good' : 'text-bad'
                        }`}
                      >
                        {isInc ? '+' : '-'}
                        {formatLSD(tx.amount)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Metadata Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-3 pt-2 border-t border-line">
            <span>
              อัปเดตล่าสุด:{' '}
              <strong className="font-mono text-ink">
                {project.updatedDate} {project.updatedTime} น.
              </strong>
            </span>
            <span>
              ผู้บันทึก: <strong className="text-ink">{project.updatedBy}</strong>
            </span>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            {isAdmin && onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(project.id);
                }}
                className="press inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-raised hover:bg-brand hover:text-white text-ink text-sm font-medium transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>อัพเดทโครงการ</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="press px-5 py-2 rounded-lg bg-brand hover:bg-brand-deep text-white text-sm font-medium transition-colors cursor-pointer"
            >
              ปิดหน้าต่าง
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
