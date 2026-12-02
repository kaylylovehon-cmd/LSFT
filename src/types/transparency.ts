export type RoleMode = 'public' | 'admin';
export type MainTab = 'budget' | 'finance';
export type FinanceSubTab = 'detailed' | 'summary';
export type FinanceMonth = string; // 'YYYY-MM', e.g. '2026-11'
export type LedgerTypeFilter = 'all' | 'income' | 'expense';
export type ProjectStatus = 'approved' | 'in_progress' | 'completed';
export type TransactionType = 'income' | 'expense';

export interface ProjectUpdateLog {
  id: string;
  date: string;
  time: string;
  updatedBy: string;
  note: string;
  status: ProjectStatus;
  progress: number;
  budgetAdded: number;
  spentAdded: number;
  budgetAfter: number;
  spentTotalAfter: number;
  remainingAfter: number;
}

export interface Project {
  id: string;
  name: string;
  category: string;
  status: ProjectStatus;
  budget: number;
  progress: number;
  updatedDate: string;
  updatedTime: string;
  updatedBy: string;
  description: string;
  updateLogs?: ProjectUpdateLog[];
}

export interface Transaction {
  id: string;
  date: string;
  time: string;
  type: TransactionType;
  title: string;
  category: string;
  projectId: string;
  party: string;
  amount: number;
  updatedBy: string;
}

export interface DeletionLog {
  id: string;
  deletedAt: string;
  itemType: string;
  itemSummary: string;
  amount: number;
  originalUpdater: string;
  deletedBy: string;
  reason: string;
}

export const PROJECT_CATEGORIES = [
  'ให้ความรู้ทางการเมืองแก่ประชาชน',
  'วิจัยและพัฒนานโยบายสาธารณะ',
  'พัฒนาสาขาพรรคและตัวแทนจังหวัด',
  'พัฒนาระบบฐานข้อมูลและเทคโนโลยี',
] as const;

export const INCOME_CATEGORIES = [
  { name: 'งบประมาณจากรัฐ' },
  { name: 'รายได้จากโครงการ' },
  { name: 'รายได้อื่นๆ' },
] as const;

export const EXPENSE_CATEGORIES = [
  { name: 'เพิ่มงบประมาณโครงการ' },
  { name: 'ค่าใช้จ่ายอื่นๆ' },
] as const;

export const PIE_PALETTE = ['#b3141c', '#c9a24e', '#15803d', '#1d4ed8', '#8a0f15', '#a35a06'];

export const DEFAULT_PROJECTS: Project[] = [
  {
    id: 'PRJ-01',
    name: 'โครงการอบรมเยาวชนและพลเมืองประชาธิปไตย 4 ภูมิภาค',
    category: 'ให้ความรู้ทางการเมืองแก่ประชาชน',
    status: 'in_progress',
    budget: 900000,
    progress: 80,
    updatedDate: '2026-11-15',
    updatedTime: '14:20',
    updatedBy: 'นายธนากร วงศ์สุวรรณ (เหรัญญิกพรรค)',
    description:
      'จัดค่ายอบรมเชิงปฏิบัติการเรื่องสิทธิพลเมือง รัฐธรรมนูญ และการมีส่วนร่วมทางการเมือง ดำเนินการแล้วเสร็จ 3 ภูมิภาค (เหนือ อีสาน กลาง) มีผู้เข้าร่วมรวม 620 คน อยู่ระหว่างเตรียมจัดภาคใต้',
    updateLogs: [
      {
        id: 'LOG-002',
        date: '2026-11-15',
        time: '14:20',
        updatedBy: 'นายธนากร วงศ์สุวรรณ (เหรัญญิกพรรค)',
        note: 'ดำเนินการจัดอบรมภาคกลางแล้วเสร็จ และสรุปค่าเดินทางวิทยากร เตรียมพร้อมจัดภาคใต้เป็นลำดับถัดไป',
        status: 'in_progress',
        progress: 80,
        budgetAdded: 0,
        spentAdded: 260000,
        budgetAfter: 900000,
        spentTotalAfter: 720000,
        remainingAfter: 180000,
      },
      {
        id: 'LOG-001',
        date: '2026-05-18',
        time: '15:10',
        updatedBy: 'น.ส.กานดา ศิริวัฒน์ (ผู้ช่วยเหรัญญิก)',
        note: 'จัดค่ายอบรมภาคเหนือและภาคอีสานแล้วเสร็จ มีผู้เข้าร่วม 410 คน',
        status: 'in_progress',
        progress: 50,
        budgetAdded: 900000,
        spentAdded: 460000,
        budgetAfter: 900000,
        spentTotalAfter: 460000,
        remainingAfter: 440000,
      },
    ],
  },
  {
    id: 'PRJ-02',
    name: 'โครงการวิจัยนโยบายเศรษฐกิจสีเขียวและพลังงานสะอาด',
    category: 'วิจัยและพัฒนานโยบายสาธารณะ',
    status: 'completed',
    budget: 650000,
    progress: 100,
    updatedDate: '2026-08-25',
    updatedTime: '16:45',
    updatedBy: 'ดร.พิมพ์ชนก อรุณรุ่ง (ฝ่ายนโยบาย)',
    description:
      'ร่วมกับสถาบันวิชาการและนักวิจัยอิสระศึกษาโครงสร้างค่าไฟฟ้าและพลังงานหมุนเวียน จัดทำเป็นชุดข้อเสนอเชิงนโยบายและร่างกฎหมายเสนอต่อรัฐสภาเรียบร้อยแล้ว',
    updateLogs: [
      {
        id: 'LOG-002',
        date: '2026-08-25',
        time: '16:45',
        updatedBy: 'ดร.พิมพ์ชนก อรุณรุ่ง (ฝ่ายนโยบาย)',
        note: 'ส่งมอบเล่มรายงานวิจัยฉบับสมบูรณ์และชุดร่างกฎหมายต่อรัฐสภา ปิดโครงการครบถ้วน 100%',
        status: 'completed',
        progress: 100,
        budgetAdded: 0,
        spentAdded: 240000,
        budgetAfter: 650000,
        spentTotalAfter: 640000,
        remainingAfter: 10000,
      },
      {
        id: 'LOG-001',
        date: '2026-03-10',
        time: '16:00',
        updatedBy: 'น.ส.กานดา ศิริวัฒน์ (ผู้ช่วยเหรัญญิก)',
        note: 'อนุมัติงบตั้งต้นและเบิกจ่ายค่าวิจัยงวดแรกให้สถาบันวิจัยนโยบายสาธารณะเพื่ออนาคต',
        status: 'in_progress',
        progress: 45,
        budgetAdded: 650000,
        spentAdded: 400000,
        budgetAfter: 650000,
        spentTotalAfter: 400000,
        remainingAfter: 250000,
      },
    ],
  },
  {
    id: 'PRJ-03',
    name: 'โครงการยกระดับสาขาพรรคและศูนย์รับเรื่องราวร้องทุกข์',
    category: 'พัฒนาสาขาพรรคและตัวแทนจังหวัด',
    status: 'in_progress',
    budget: 550000,
    progress: 75,
    updatedDate: '2026-10-20',
    updatedTime: '10:30',
    updatedBy: 'นายธนากร วงศ์สุวรรณ (เหรัญญิกพรรค)',
    description:
      'สนับสนุนอุปกรณ์สำนักงานและจัดอบรมคณะกรรมการสาขาพรรคประจำจังหวัด 16 แห่ง เพื่อเป็นจุดรับเรื่องร้องเรียนปัญหาปากท้องและประสานงานช่วยเหลือประชาชนในพื้นที่',
    updateLogs: [
      {
        id: 'LOG-002',
        date: '2026-10-20',
        time: '10:30',
        updatedBy: 'นายธนากร วงศ์สุวรรณ (เหรัญญิกพรรค)',
        note: 'จัดตั้งและอบรมคณะกรรมการสาขาพรรคประจำจังหวัดครบ 16 แห่งตามแผน พร้อมเปิดศูนย์รับเรื่องราวร้องทุกข์',
        status: 'in_progress',
        progress: 75,
        budgetAdded: 0,
        spentAdded: 0,
        budgetAfter: 550000,
        spentTotalAfter: 0,
        remainingAfter: 550000,
      },
      {
        id: 'LOG-001',
        date: '2026-09-19',
        time: '11:25',
        updatedBy: 'นายธนากร วงศ์สุวรรณ (เหรัญญิกพรรค)',
        note: 'จัดสรรเงินภาษีประจำปีเพิ่มเติม +150,000.00 LSD เข้าวงเงินโครงการตามมติคณะกรรมการบริหารพรรค',
        status: 'in_progress',
        progress: 40,
        budgetAdded: 150000,
        spentAdded: 0,
        budgetAfter: 550000,
        spentTotalAfter: 0,
        remainingAfter: 550000,
      },
    ],
  },
  {
    id: 'PRJ-04',
    name: 'โครงการพัฒนาระบบฐานข้อมูลสมาชิกและบัญชีเปิดเผยดิจิทัล',
    category: 'พัฒนาระบบฐานข้อมูลและเทคโนโลยี',
    status: 'approved',
    budget: 400000,
    progress: 45,
    updatedDate: '2026-11-29',
    updatedTime: '11:15',
    updatedBy: 'น.ส.กานดา ศิริวัฒน์ (ผู้ช่วยเหรัญญิก)',
    description:
      'พัฒนาระบบยืนยันตัวตนสมาชิกพรรคออนไลน์และแดชบอร์ดรายงานการใช้จ่ายงบประมาณแบบเรียลไทม์ เพื่อยกระดับความโปร่งใสตามมาตรฐาน กกต.',
    updateLogs: [
      {
        id: 'LOG-001',
        date: '2026-11-29',
        time: '11:15',
        updatedBy: 'น.ส.กานดา ศิริวัฒน์ (ผู้ช่วยเหรัญญิก)',
        note: 'อนุมัติงบประมาณโครงการและออกแบบโครงสร้างระบบฐานข้อมูลสมาชิกพรรคออนไลน์',
        status: 'approved',
        progress: 45,
        budgetAdded: 400000,
        spentAdded: 0,
        budgetAfter: 400000,
        spentTotalAfter: 0,
        remainingAfter: 400000,
      },
    ],
  },
];

export const DEFAULT_TRANSACTIONS: Transaction[] = [
  // Q1 (Jan - Mar 2026)
  {
    id: 'TX-001',
    date: '2026-01-20',
    time: '09:30',
    type: 'income',
    title: 'รับเงินอุดหนุนจากกองทุนเพื่อการพัฒนาพรรคการเมือง (งวดที่ 1)',
    category: 'รายได้จากโครงการ',
    projectId: 'PRJ-01',
    party: 'สำนักงานคณะกรรมการการเลือกตั้ง (งบอุดหนุนรัฐ 100%)',
    amount: 1500000,
    updatedBy: 'นายธนากร วงศ์สุวรรณ (เหรัญญิกพรรค)',
  },
  {
    id: 'TX-002',
    date: '2026-02-18',
    time: '13:15',
    type: 'income',
    title: 'รับเงินอุดหนุนจากผู้เสียภาษีเงินได้ประจำปี (รหัสพรรคการเมือง)',
    category: 'รายได้อื่นๆ',
    projectId: '',
    party: 'กรมสรรพากร / กองทุนเพื่อการพัฒนาพรรคการเมือง (ภาษีประจำปี)',
    amount: 420000,
    updatedBy: 'นายธนากร วงศ์สุวรรณ (เหรัญญิกพรรค)',
  },
  {
    id: 'TX-003',
    date: '2026-03-10',
    time: '15:40',
    type: 'expense',
    title: 'จ่ายค่าจ้างทำวิจัยและจัดทำร่างนโยบายพลังงานสะอาด (งวดแรก)',
    category: 'ค่าใช้จ่ายอื่นๆ',
    projectId: 'PRJ-02',
    party: 'สถาบันวิจัยนโยบายสาธารณะเพื่ออนาคต',
    amount: 400000,
    updatedBy: 'น.ส.กานดา ศิริวัฒน์ (ผู้ช่วยเหรัญญิก)',
  },
  // Q2 (Apr - Jun 2026)
  {
    id: 'TX-004',
    date: '2026-04-25',
    time: '10:05',
    type: 'income',
    title: 'รับดอกเบี้ยเงินกู้และผลตอบแทนบัญชีเงินฝากกองทุนพรรค',
    category: 'รายได้อื่นๆ',
    projectId: '',
    party: 'ธนาคารกรุงไทย จำกัด (มหาชน) - ดอกเบี้ยเงินกู้/เงินฝาก',
    amount: 85000,
    updatedBy: 'นายธนากร วงศ์สุวรรณ (เหรัญญิกพรรค)',
  },
  {
    id: 'TX-005',
    date: '2026-05-18',
    time: '14:50',
    type: 'expense',
    title: 'ค่าจัดอบรมเยาวชนประชาธิปไตย ภาคเหนือและภาคอีสาน',
    category: 'ค่าใช้จ่ายอื่นๆ',
    projectId: 'PRJ-01',
    party: 'ศูนย์ประชุมนานาชาติเชียงใหม่ และ โรงแรมพูลแมน ขอนแก่น',
    amount: 460000,
    updatedBy: 'น.ส.กานดา ศิริวัฒน์ (ผู้ช่วยเหรัญญิก)',
  },
  // Q3 (Jul - Sep 2026)
  {
    id: 'TX-006',
    date: '2026-07-15',
    time: '09:45',
    type: 'income',
    title: 'รับเงินอุดหนุนจากกองทุนเพื่อการพัฒนาพรรคการเมือง (งวดที่ 2)',
    category: 'รายได้จากโครงการ',
    projectId: 'PRJ-03',
    party: 'สำนักงานคณะกรรมการการเลือกตั้ง (งบอุดหนุนรัฐ 100%)',
    amount: 1000000,
    updatedBy: 'นายธนากร วงศ์สุวรรณ (เหรัญญิกพรรค)',
  },
  {
    id: 'TX-007',
    date: '2026-08-24',
    time: '16:10',
    type: 'expense',
    title: 'จ่ายค่าปิดโครงการวิจัยและจัดพิมพ์เล่มรายงานนโยบายพลังงานสะอาด',
    category: 'ค่าใช้จ่ายอื่นๆ',
    projectId: 'PRJ-02',
    party: 'สถาบันวิจัยนโยบายสาธารณะเพื่ออนาคต',
    amount: 240000,
    updatedBy: 'น.ส.กานดา ศิริวัฒน์ (ผู้ช่วยเหรัญญิก)',
  },
  {
    id: 'TX-008',
    date: '2026-09-19',
    time: '11:25',
    type: 'expense',
    title: 'จัดสรรเงินภาษีประจำปีเพิ่มเข้าโครงการยกระดับสาขาพรรคและศูนย์รับเรื่องราวร้องทุกข์',
    category: 'เพิ่มงบประมาณโครงการ',
    projectId: 'PRJ-03',
    party: 'จัดสรรเข้าวงเงินโครงการ PRJ-03 (มติคณะกรรมการบริหารพรรค)',
    amount: 150000,
    updatedBy: 'นายธนากร วงศ์สุวรรณ (เหรัญญิกพรรค)',
  },
  // Q4 (Oct - Dec 2026)
  {
    id: 'TX-009',
    date: '2026-10-28',
    time: '10:00',
    type: 'income',
    title: 'รับดอกเบี้ยเงินกู้และผลตอบแทนประจำงวดครึ่งปีหลัง',
    category: 'รายได้อื่นๆ',
    projectId: '',
    party: 'ธนาคารกรุงไทย จำกัด (มหาชน) - ดอกเบี้ยเงินกู้/เงินฝาก',
    amount: 92000,
    updatedBy: 'นายธนากร วงศ์สุวรรณ (เหรัญญิกพรรค)',
  },
  {
    id: 'TX-010',
    date: '2026-11-08',
    time: '15:15',
    type: 'expense',
    title: 'ค่าจัดอบรมเยาวชนประชาธิปไตย ภาคกลาง และค่าเดินทางวิทยากร',
    category: 'ค่าใช้จ่ายอื่นๆ',
    projectId: 'PRJ-01',
    party: 'โรงแรมแกรนด์ ริเวอร์ไซด์ กรุงเทพฯ',
    amount: 260000,
    updatedBy: 'น.ส.กานดา ศิริวัฒน์ (ผู้ช่วยเหรัญญิก)',
  },
];

export const DEFAULT_DELETION_LOGS: DeletionLog[] = [
  {
    id: 'DEL-001',
    deletedAt: '2026-06-03 17:12',
    itemType: 'รายการงบการเงิน (ค่าใช้จ่ายอื่นๆ)',
    itemSummary: 'TX-005B: ค่าเช่าอุปกรณ์โสตทัศนูปกรณ์งานอบรมภาคเหนือ',
    amount: 45000,
    originalUpdater: 'น.ส.กานดา ศิริวัฒน์ (ผู้ช่วยเหรัญญิก)',
    deletedBy: 'นายธนากร วงศ์สุวรรณ (เหรัญญิกพรรค)',
    reason: 'ผู้รับจ้างรวมยอดค่าอุปกรณ์ไว้ในบิลหลักของโรงแรมแล้ว จึงลบรายการที่บันทึกซ้ำซ้อนออก',
  },
];

export function formatLSD(num: number, showSign = false): string {
  const absVal = Math.abs(Number(num)).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (showSign) {
    return (num >= 0 ? '+' : '-') + absVal + ' LSD';
  }
  return (num < 0 ? '-' : '') + absVal + ' LSD';
}

export function getCurrentDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentTimeStr(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getProjectActualSpent(transactions: Transaction[], projectId: string): number {
  return transactions
    .filter(
      (tx) =>
        tx.type === 'expense' &&
        tx.projectId === projectId &&
        tx.category !== 'เพิ่มงบประมาณโครงการ'
    )
    .reduce((sum, tx) => sum + Number(tx.amount), 0);
}

const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

export function formatThaiMonth(yearMonth: string): string {
  const match = yearMonth.match(/^(\d{4})-(\d{2})$/);
  if (!match) return yearMonth;
  const yearBE = parseInt(match[1], 10) + 543;
  const monthIdx = parseInt(match[2], 10) - 1;
  const monthName = THAI_MONTHS[monthIdx] ?? match[2];
  return `${monthName} ${yearBE}`;
}

export function getAvailableMonths(transactions: Transaction[]): string[] {
  const monthSet = new Set<string>();
  for (let m = 1; m <= 12; m++) {
    monthSet.add(`2026-${String(m).padStart(2, '0')}`);
  }
  transactions.forEach((tx) => {
    if (/^\d{4}-\d{2}/.test(tx.date)) {
      monthSet.add(tx.date.slice(0, 7));
    }
  });
  return Array.from(monthSet).sort();
}

export function filterTransactionsByMonth(
  txList: Transaction[],
  yearMonth: string
): Transaction[] {
  return txList.filter((tx) => tx.date.startsWith(yearMonth));
}

export function getOpeningBalanceBeforeMonth(
  txList: Transaction[],
  yearMonth: string
): number {
  return txList
    .filter((tx) => /^\d{4}-\d{2}/.test(tx.date) && tx.date.slice(0, 7) < yearMonth)
    .reduce(
      (bal, tx) =>
        tx.type === 'income' ? bal + Number(tx.amount) : bal - Number(tx.amount),
      0
    );
}

export function generateNextId(prefix: string, existingIds: string[], padLength: number): string {
  let maxNum = 0;
  for (const id of existingIds) {
    const match = id.match(new RegExp(`^${prefix}-(\\d+)$`));
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `${prefix}-${String(maxNum + 1).padStart(padLength, '0')}`;
}

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  approved: 'อนุมัติแล้ว',
  in_progress: 'กำลังดำเนินการ',
  completed: 'เสร็จสิ้น',
};

export function getProjectUpdateLogs(
  project: Project,
  actualSpent: number
): ProjectUpdateLog[] {
  if (project.updateLogs && project.updateLogs.length > 0) {
    return project.updateLogs;
  }
  return [
    {
      id: 'LOG-001',
      date: project.updatedDate,
      time: project.updatedTime,
      updatedBy: project.updatedBy,
      note: project.description,
      status: project.status,
      progress: project.progress,
      budgetAdded: Number(project.budget),
      spentAdded: actualSpent,
      budgetAfter: Number(project.budget),
      spentTotalAfter: actualSpent,
      remainingAfter: Number(project.budget) - actualSpent,
    },
  ];
}
