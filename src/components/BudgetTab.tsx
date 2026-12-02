import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  History,
  Inbox,
  PlusCircle,
  RefreshCw,
  Trash2,
  UserCheck,
} from 'lucide-react';
import {
  PIE_PALETTE,
  Project,
  ProjectStatus,
  RoleMode,
  Transaction,
  formatLSD,
  getProjectActualSpent,
  getProjectUpdateLogs,
} from '../types/transparency';
import { PieChartCanvas } from './PieChartCanvas';

interface BudgetTabProps {
  role: RoleMode;
  projects: Project[];
  transactions: Transaction[];
  highlightedProjectId: string | null;
  onHighlightProject: (projectId: string) => void;
  onViewProject: (projectId: string) => void;
  onOpenProjectModal: (projectId?: string) => void;
  onOpenDeleteProject: (projectId: string) => void;
}

type StatusTabKey = 'all' | ProjectStatus;

const STATUS_TABS: { key: StatusTabKey; label: string }[] = [
  { key: 'all', label: 'ทั้งหมด' },
  { key: 'completed', label: 'เสร็จสิ้น' },
  { key: 'in_progress', label: 'กำลังดำเนินการ' },
  { key: 'approved', label: 'อนุมัติแล้ว' },
];

export function BudgetTab({
  role,
  projects,
  transactions,
  highlightedProjectId,
  onHighlightProject,
  onViewProject,
  onOpenProjectModal,
  onOpenDeleteProject,
}: BudgetTabProps) {
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const [activeStatusTab, setActiveStatusTab] = useState<StatusTabKey>('all');

  const {
    enrichedProjects,
    inProgressProjects,
    statusCounts,
    filteredProjects,
    totalStateBudget,
    totalStateSpent,
    totalRemaining,
    spentPct,
    overBudgetCount,
    pieLabels,
    pieData,
    pieColors,
  } = useMemo(() => {
    let budgetSum = 0;
    let spentSum = 0;
    let overCount = 0;

    const counts: Record<StatusTabKey, number> = {
      all: projects.length,
      completed: 0,
      in_progress: 0,
      approved: 0,
    };

    const enriched = projects.map((p, idx) => {
      const actualSpent = getProjectActualSpent(transactions, p.id);
      const remaining = Number(p.budget) - actualSpent;
      const isOver = actualSpent > Number(p.budget);
      if (isOver) overCount++;

      counts[p.status] = (counts[p.status] || 0) + 1;

      budgetSum += Number(p.budget);
      spentSum += actualSpent;

      return {
        ...p,
        actualSpent,
        remaining,
        isOver,
        color: PIE_PALETTE[idx % PIE_PALETTE.length],
      };
    });

    const rem = budgetSum - spentSum;
    const pct = budgetSum > 0 ? (spentSum / budgetSum) * 100 : 0;

    const filtered =
      activeStatusTab === 'all'
        ? enriched
        : enriched.filter((p) => p.status === activeStatusTab);

    return {
      enrichedProjects: enriched,
      inProgressProjects: enriched.filter((p) => p.status === 'in_progress'),
      statusCounts: counts,
      filteredProjects: filtered,
      totalStateBudget: budgetSum,
      totalStateSpent: spentSum,
      totalRemaining: rem,
      spentPct: pct,
      overBudgetCount: overCount,
      pieLabels: enriched.map((p) => p.name),
      pieData: enriched.map((p) => Number(p.budget)),
      pieColors: enriched.map((p) => p.color),
    };
  }, [projects, transactions, activeStatusTab]);

  const safeCarouselIndex =
    inProgressProjects.length > 0 ? carouselIndex % inProgressProjects.length : 0;

  useEffect(() => {
    if (inProgressProjects.length <= 1 || isCarouselPaused) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setCarouselIndex((prev) => (prev + 1) % inProgressProjects.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [inProgressProjects.length, isCarouselPaused]);

  const activeSlide = inProgressProjects[safeCarouselIndex] ?? null;

  return (
    <section className="space-y-8">
      {/* Section Header & Admin Button */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-ink">
            งบประมาณ &amp; ความคืบหน้าโครงการ
          </h2>
          <p className="text-sm text-ink-2 mt-1">
            แสดงวงเงินงบประมาณจากรัฐที่ตั้งไว้ เปรียบเทียบยอดใช้จ่ายจริง และประวัติการอัปเดตความคืบหน้า
          </p>
        </div>

        {role === 'admin' && (
          <button
            type="button"
            onClick={() => onOpenProjectModal()}
            className="press inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-brand hover:bg-brand-deep text-white font-medium text-sm transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ เพิ่มโครงการใหม่</span>
          </button>
        )}
      </div>

      {/* IN-PROGRESS PROJECTS CAROUSEL */}
      <div
        className="bg-surface rounded-2xl border border-line overflow-hidden"
        onMouseEnter={() => setIsCarouselPaused(true)}
        onMouseLeave={() => setIsCarouselPaused(false)}
      >
        <div className="px-5 py-3.5 bg-raised/60 border-b border-line flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="font-display text-sm sm:text-base font-semibold text-ink">
              โครงการที่กำลังดำเนินการอยู่
            </span>
            <span className="text-xs font-mono text-warn bg-warn-soft px-2 py-0.5 rounded-md font-medium">
              {inProgressProjects.length} โครงการ
            </span>
          </div>

          {inProgressProjects.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-ink-3 mr-1">
                {safeCarouselIndex + 1} / {inProgressProjects.length}
              </span>
              <button
                type="button"
                onClick={() =>
                  setCarouselIndex(
                    (prev) =>
                      (prev - 1 + inProgressProjects.length) %
                      inProgressProjects.length
                  )
                }
                aria-label="โครงการก่อนหน้า"
                className="press w-8 h-8 rounded-lg bg-surface border border-line-strong flex items-center justify-center text-ink-2 hover:text-ink cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setCarouselIndex((prev) => (prev + 1) % inProgressProjects.length)
                }
                aria-label="โครงการถัดไป"
                className="press w-8 h-8 rounded-lg bg-surface border border-line-strong flex items-center justify-center text-ink-2 hover:text-ink cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {activeSlide ? (
          <div
            onClick={() => onViewProject(activeSlide.id)}
            className="p-5 sm:p-6 cursor-pointer hover:bg-paper/40 transition-colors"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-8 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-semibold text-brand">
                    {activeSlide.id}
                  </span>
                  <span aria-hidden="true" className="text-ink-3">·</span>
                  <span className="text-ink-3">{activeSlide.category}</span>
                  <span aria-hidden="true" className="text-ink-3">·</span>
                  <span className="px-2 py-0.5 rounded-md bg-warn-soft text-warn font-medium">
                    กำลังดำเนินการ
                  </span>
                </div>

                <h3 className="font-display text-lg sm:text-xl font-semibold text-ink">
                  {activeSlide.name}
                </h3>

                <p className="text-sm text-ink-2 leading-relaxed">
                  {activeSlide.description}
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-ink-3">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-brand" />
                    อัปเดตล่าสุด:{' '}
                    <strong className="font-mono text-ink">
                      {activeSlide.updatedDate} {activeSlide.updatedTime} น.
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-brand" />
                    โดย: <strong className="text-ink">{activeSlide.updatedBy}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1 text-brand font-medium">
                    <Eye className="w-3.5 h-3.5" />
                    คลิกเพื่ออ่านรายละเอียดโครงการ
                  </span>
                </div>
              </div>

              <div className="lg:col-span-4 bg-paper rounded-xl p-4 border border-line space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-ink-3">ความคืบหน้าโครงการ</span>
                  <span className="font-mono text-lg font-semibold text-brand">
                    {activeSlide.progress}%
                  </span>
                </div>
                <div className="w-full h-2.5 bg-raised rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-brand transition-all duration-500"
                    style={{ width: `${activeSlide.progress}%` }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-line text-xs">
                  <div>
                    <span className="text-ink-3 block">งบโครงการ</span>
                    <span className="font-mono font-semibold text-ink tabular-nums">
                      {formatLSD(activeSlide.budget)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-ink-3 block">ใช้จ่ายจริงแล้ว</span>
                    <span className="font-mono font-semibold text-brand tabular-nums">
                      {formatLSD(activeSlide.actualSpent)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {inProgressProjects.length > 1 && (
              <div
                className="flex items-center justify-center gap-2 mt-5 pt-4 border-t border-line"
                onClick={(e) => e.stopPropagation()}
              >
                {inProgressProjects.map((proj, idx) => (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => setCarouselIndex(idx)}
                    aria-label={`ไปยัง ${proj.name}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === safeCarouselIndex
                        ? 'w-7 bg-brand'
                        : 'w-2 bg-line-strong hover:bg-ink-3'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-ink-3">
            ไม่มีโครงการที่กำลังดำเนินการอยู่ในขณะนี้
          </div>
        )}
      </div>

      {/* 3 Summary KPI Strip */}
      <dl className="grid grid-cols-1 md:grid-cols-3 gap-6 border-y border-line py-6">
        <div>
          <dt className="text-[13px] text-ink-3">งบประมาณจากรัฐที่ได้รับจัดสรรทั้งหมด</dt>
          <dd className="mt-1 font-mono text-[26px] leading-tight font-semibold tabular-nums text-ink">
            {formatLSD(totalStateBudget)}
          </dd>
          <p className="mt-1.5 text-xs text-ink-3">
            วงเงินตั้งต้นที่ได้รับอนุมัติจากรัฐรวมทุกโครงการ
          </p>
        </div>

        <div>
          <dt className="text-[13px] text-ink-3">ใช้จ่ายจริงแล้ว (เชื่อมโยงจากงบการเงิน)</dt>
          <dd className="mt-1 font-mono text-[26px] leading-tight font-semibold tabular-nums text-brand">
            {formatLSD(totalStateSpent)}
          </dd>
          <p className="mt-1.5 text-xs text-ink-2">
            คิดเป็นสัดส่วนการเบิกจ่าย{' '}
            <span className="font-mono font-semibold text-brand">{spentPct.toFixed(1)}%</span>
          </p>
        </div>

        <div>
          <dt className="text-[13px] text-ink-3">งบประมาณคงเหลือตามแผน</dt>
          <dd
            className={`mt-1 font-mono text-[26px] leading-tight font-semibold tabular-nums ${
              totalRemaining < 0 ? 'text-bad' : 'text-good'
            }`}
          >
            {formatLSD(totalRemaining)}
          </dd>
          <p className="mt-1.5 text-xs">
            {overBudgetCount > 0 ? (
              <span className="text-bad font-medium">
                แจ้งเตือน: มี {overBudgetCount} โครงการที่ใช้จ่ายเกินวงเงินรัฐ
              </span>
            ) : (
              <span className="text-good">
                ทุกโครงการอยู่ภายใต้กรอบงบประมาณที่รัฐอนุมัติ
              </span>
            )}
          </p>
        </div>
      </dl>

      {/* Full Pie Chart + Project Allocation Summary Card */}
      <div className="bg-surface rounded-2xl p-6 border border-line">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 pb-4 border-b border-line">
          <div>
            <h3 className="font-display text-base sm:text-lg font-semibold text-ink">
              สัดส่วนการจัดสรรงบประมาณจากรัฐแยกตามโครงการ
            </h3>
            <p className="text-xs text-ink-3 mt-0.5">
              กราฟวงกลมแสดงสัดส่วนวงเงินตั้งต้นของแต่ละโครงการ (คลิกที่ชิ้นส่วนกราฟหรือรายการด้านขวาเพื่อเปิดดูรายละเอียด)
            </p>
          </div>
          <span className="text-xs font-mono text-ink-2 bg-raised px-3 py-1 rounded-lg border border-line self-start sm:self-auto">
            รวม {enrichedProjects.length} โครงการ
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Full Pie Chart */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            <PieChartCanvas
              labels={pieLabels}
              data={pieData}
              colors={pieColors}
              onSliceClick={(idx) => {
                const clicked = enrichedProjects[idx];
                if (clicked) {
                  onHighlightProject(clicked.id);
                  onViewProject(clicked.id);
                }
              }}
              tooltipFormatter={(val) => {
                const pct =
                  totalStateBudget > 0 ? ((val / totalStateBudget) * 100).toFixed(1) : '0';
                return ` งบรัฐจัดสรร: ${val.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                })} LSD (${pct}%)`;
              }}
            />
          </div>

          {/* Project Summary Breakdown List */}
          <div className="lg:col-span-7 divide-y divide-line border-y border-line">
            {enrichedProjects.map((p) => {
              const sharePct =
                totalStateBudget > 0
                  ? ((p.budget / totalStateBudget) * 100).toFixed(1)
                  : '0.0';
              const isSelected = highlightedProjectId === p.id;
              return (
                <div
                  key={p.id}
                  onClick={() => {
                    onHighlightProject(p.id);
                    onViewProject(p.id);
                  }}
                  className={`py-3.5 px-3 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                    isSelected ? 'bg-brand-soft/70' : 'hover:bg-paper'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: p.color }}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-ink truncate">
                        {p.id}: {p.name}
                      </div>
                      <div className="text-xs text-ink-3">{p.category}</div>
                    </div>
                  </div>
                  <div className="flex sm:flex-col items-baseline sm:items-end justify-between shrink-0 pl-6 sm:pl-0">
                    <span className="font-mono font-semibold text-sm tabular-nums text-ink">
                      {formatLSD(p.budget)}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-ink-3">
                      สัดส่วน {sharePct}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* STATUS TABS BELOW THE CHART: ทั้งหมด | เสร็จสิ้น | กำลังดำเนินการ | อนุมัติแล้ว (No scrollbar) */}
      <div className="space-y-5">
        <div className="border-b border-line">
          <div
            className="flex flex-wrap items-center gap-x-7 gap-y-2"
            role="tablist"
            aria-label="สถานะโครงการ"
          >
            {STATUS_TABS.map((tab) => {
              const isActive = activeStatusTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveStatusTab(tab.key)}
                  className={
                    isActive
                      ? '-mb-px shrink-0 inline-flex items-center gap-2 border-b-2 border-brand pb-3 text-[15px] font-semibold text-ink transition-colors cursor-pointer whitespace-nowrap'
                      : '-mb-px shrink-0 inline-flex items-center gap-2 border-b-2 border-transparent pb-3 text-[15px] font-medium text-ink-3 hover:text-ink transition-colors cursor-pointer whitespace-nowrap'
                  }
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-xs px-2 py-0.5 rounded-md ${
                      isActive ? 'bg-brand-soft text-brand' : 'bg-raised text-ink-3'
                    }`}
                  >
                    {statusCounts[tab.key]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Project Detail Cards Grid */}
        {filteredProjects.length === 0 ? (
          <div className="bg-surface rounded-2xl border border-line py-12 text-center text-ink-3">
            <Inbox className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p className="text-sm">
              ยังไม่มีโครงการในสถานะ &quot;
              {STATUS_TABS.find((t) => t.key === activeStatusTab)?.label}&quot;
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredProjects.map((p) => {
              const spendPct = p.budget > 0 ? (p.actualSpent / p.budget) * 100 : 0;
              const isHighlighted = highlightedProjectId === p.id;

              let statusText = 'อนุมัติแล้ว';
              let statusClass = 'text-info bg-info-soft';
              if (p.isOver) {
                statusText = 'เกินงบประมาณ';
                statusClass = 'text-bad bg-bad-soft';
              } else if (p.status === 'completed') {
                statusText = 'เสร็จสิ้น';
                statusClass = 'text-good bg-good-soft';
              } else if (p.status === 'in_progress') {
                statusText = 'กำลังดำเนินการ';
                statusClass = 'text-warn bg-warn-soft';
              }

              return (
                <div
                  key={p.id}
                  onClick={() => onViewProject(p.id)}
                  className={`bg-surface rounded-2xl p-6 border cursor-pointer hover:border-brand/50 ${
                    isHighlighted
                      ? 'border-brand ring-2 ring-brand/15'
                      : p.isOver
                      ? 'border-bad/40'
                      : 'border-line'
                  } flex flex-col justify-between transition-all`}
                >
                  <div>
                    {/* Quiet metadata line + Admin actions */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-mono font-medium text-ink-2">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: p.color }}
                          />
                          {p.id}
                        </span>
                        <span aria-hidden="true" className="text-ink-3">·</span>
                        <span className="text-ink-3">{p.category}</span>
                        <span aria-hidden="true" className="text-ink-3">·</span>
                        <span className={`px-2 py-0.5 rounded-md font-medium ${statusClass}`}>
                          {statusText}
                        </span>
                      </div>

                      {role === 'admin' && (
                        <div
                          className="flex items-center gap-1.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => onOpenProjectModal(p.id)}
                            className="press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-raised hover:bg-brand hover:text-white text-xs font-medium text-ink transition-colors cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>อัพเดทโครงการ</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenDeleteProject(p.id)}
                            className="press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-bad-soft hover:bg-bad text-bad hover:text-white text-xs font-medium transition-colors cursor-pointer"
                            title="ลบโครงการ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>ลบ</span>
                          </button>
                        </div>
                      )}
                    </div>

                    <h4 className="font-display text-base sm:text-lg font-semibold text-ink mb-3">
                      {p.name}
                    </h4>

                    {/* Activity Update Prose */}
                    <div className="border-t border-line pt-3 mb-3">
                      <div className="text-[12px] font-medium text-ink-3 mb-1">
                        อัปเดตการดำเนินงานล่าสุด (นำเงินก้อนนี้ไปทำอะไรบ้าง)
                      </div>
                      <p className="text-[14px] text-ink-2 leading-relaxed">{p.description}</p>
                    </div>

                    {/* Recent Project Update Logs Preview */}
                    {(() => {
                      const logs = getProjectUpdateLogs(p, p.actualSpent);
                      const recentLogs = logs.slice(0, 2);
                      return (
                        <div className="bg-paper rounded-xl border border-line p-3 mb-4 space-y-2">
                          <div className="flex items-center justify-between text-[11px] font-semibold text-ink-2">
                            <span className="inline-flex items-center gap-1.5">
                              <History className="w-3.5 h-3.5 text-brand" />
                              <span>Log การอัพเดท ({logs.length} รายการ)</span>
                            </span>
                            {logs.length > 2 && (
                              <span className="text-brand font-medium">
                                ดูทั้งหมดในหน้าต่างโครงการ
                              </span>
                            )}
                          </div>
                          <ul className="divide-y divide-line">
                            {recentLogs.map((log) => (
                              <li key={log.id} className="py-1.5 first:pt-0 last:pb-0 text-[11px]">
                                <div className="flex flex-wrap items-center justify-between gap-1 text-ink-3">
                                  <span className="inline-flex items-center gap-1 font-medium text-ink">
                                    <span className="font-mono text-brand">{log.id}</span>
                                    <span>·</span>
                                    <UserCheck className="w-3 h-3 text-brand" />
                                    <span>{log.updatedBy}</span>
                                  </span>
                                  <span className="inline-flex items-center gap-1 font-mono">
                                    <Clock className="w-3 h-3 text-brand" />
                                    {log.date} {log.time} น.
                                  </span>
                                </div>
                                {(log.budgetAdded > 0 || log.spentAdded > 0) && (
                                  <div className="flex flex-wrap items-center gap-2 mt-1 font-mono text-[10px]">
                                    {log.budgetAdded > 0 && (
                                      <span className="text-good">
                                        +งบตั้งไว้ {formatLSD(log.budgetAdded)}
                                      </span>
                                    )}
                                    {log.spentAdded > 0 && (
                                      <span className="text-brand">
                                        +ใช้จ่ายจริง {formatLSD(log.spentAdded)}
                                      </span>
                                    )}
                                    <span className="text-ink-3">
                                      (คงเหลือ {formatLSD(log.remainingAfter)})
                                    </span>
                                  </div>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Bottom Financial & Progress Metrics */}
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-3 text-xs">
                      <div>
                        <span className="text-ink-3 block mb-0.5">งบโครงการตั้งไว้</span>
                        <span className="font-mono font-semibold tabular-nums text-ink text-xs sm:text-sm">
                          {formatLSD(p.budget)}
                        </span>
                      </div>
                      <div>
                        <span className="text-ink-3 block mb-0.5">ใช้จ่ายจริงแล้ว</span>
                        <span
                          className={`font-mono font-semibold tabular-nums ${
                            p.isOver ? 'text-bad' : 'text-brand'
                          } text-xs sm:text-sm`}
                        >
                          {formatLSD(p.actualSpent)}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-ink-3 block mb-0.5">
                          {p.isOver ? 'เกินงบ' : 'คงเหลือ'}
                        </span>
                        <span
                          className={`font-mono font-semibold tabular-nums ${
                            p.isOver ? 'text-bad' : 'text-good'
                          } text-xs sm:text-sm`}
                        >
                          {p.isOver
                            ? '+' + formatLSD(Math.abs(p.remaining))
                            : formatLSD(p.remaining)}
                        </span>
                      </div>
                    </div>

                    {/* Work Progress Bar */}
                    <div>
                      <div className="flex justify-between text-xs mb-1.5">
                        <span className="text-ink-2">
                          ความคืบหน้าโครงการ:{' '}
                          <strong className="font-mono text-ink">{p.progress}%</strong>
                        </span>
                        <span className="text-ink-2">
                          เบิกจ่ายงบ:{' '}
                          <strong
                            className={`font-mono ${
                              p.isOver ? 'text-bad' : 'text-ink'
                            }`}
                          >
                            {spendPct.toFixed(1)}%
                          </strong>
                        </span>
                      </div>
                      <div className="w-full h-2.5 bg-raised rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            p.isOver
                              ? 'bg-bad'
                              : p.status === 'completed'
                              ? 'bg-good'
                              : 'bg-brand'
                          }`}
                          style={{ width: `${p.progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-line flex items-center justify-end text-xs font-medium text-brand">
                      <span className="inline-flex items-center gap-1.5">
                        <Eye className="w-3.5 h-3.5" />
                        <span>กดดูข้อมูลโครงการ</span>
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
