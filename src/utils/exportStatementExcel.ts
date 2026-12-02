import writeXlsxFile from 'write-excel-file/browser';
import type { Row, SheetData } from 'write-excel-file/browser';
import {
  Project,
  Transaction,
  formatThaiMonth,
} from '../types/transparency';

interface ExportStatementParams {
  financeMonth: string;
  openingBalance: number;
  transactions: Transaction[];
  projects: Project[];
}

const THAI_SHORT_MONTHS = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

function formatThaiShortDate(dateStr: string): string {
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateStr;
  const yearBE = parseInt(match[1], 10) + 543;
  const monthIdx = parseInt(match[2], 10) - 1;
  const day = match[3];
  const shortMonth = THAI_SHORT_MONTHS[monthIdx] ?? match[2];
  return `${day}-${shortMonth}-${yearBE}`;
}

function getMonthDateRange(yearMonth: string): { startDate: string; endDate: string } {
  const match = yearMonth.match(/^(\d{4})-(\d{2})$/);
  if (!match) return { startDate: yearMonth, endDate: yearMonth };
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const lastDay = String(new Date(year, month, 0).getDate()).padStart(2, '0');
  return {
    startDate: formatThaiShortDate(`${yearMonth}-01`),
    endDate: formatThaiShortDate(`${yearMonth}-${lastDay}`),
  };
}

export async function exportBankStatementExcel({
  financeMonth,
  openingBalance,
  transactions,
  projects,
}: ExportStatementParams): Promise<void> {
  const monthLabel = formatThaiMonth(financeMonth);
  const { startDate, endDate } = getMonthDateRange(financeMonth);

  const sortedAsc = [...transactions].sort((a, b) => {
    const dtA = `${a.date} ${a.time || '00:00'}`;
    const dtB = `${b.date} ${b.time || '00:00'}`;
    return dtA.localeCompare(dtB) || a.id.localeCompare(b.id);
  });

  let runningBalance = openingBalance;
  let totalIncome = 0;
  let totalExpense = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  const statementRows = sortedAsc.map((tx) => {
    const amt = Number(tx.amount);
    const signedAmount = tx.type === 'income' ? amt : -amt;
    if (tx.type === 'income') {
      totalIncome += amt;
      incomeCount++;
      runningBalance += amt;
    } else {
      totalExpense += amt;
      expenseCount++;
      runningBalance -= amt;
    }
    const proj = projects.find((p) => p.id === tx.projectId);
    const detailText = [
      `${tx.id} (${tx.category})`,
      proj ? `โครงการ ${proj.id}: ${proj.name}` : '',
      tx.party,
    ]
      .filter(Boolean)
      .join(' · ');

    return {
      tx,
      signedAmount,
      balanceAfter: runningBalance,
      detailText,
    };
  });

  const endingBalance = openingBalance + totalIncome - totalExpense;
  const borderCol = '#D4D4D8';
  const headerBorderCol = '#A1A1AA';

  const sheetData: SheetData = [];

  // Row 1: Report Title (Matches reference CSV bank statement structure)
  sheetData.push([
    {
      value: `รายการเดินบัญชีงบการเงิน (${monthLabel})`,
      type: String,
      fontWeight: 'bold',
      fontSize: 12,
      textColor: '#1F1B16',
    },
  ]);

  // Row 2: Blank line
  sheetData.push([null]);

  // Row 3: Account Info & Currency
  sheetData.push([
    { value: 'รหัสบัญชี', type: String, fontWeight: 'bold', textColor: '#52525B' },
    { value: 'PARTY-2569', type: String, textColor: '#1F1B16' },
    { value: 'สกุลเงิน', type: String, fontWeight: 'bold', textColor: '#52525B' },
    { value: 'LSD', type: String, fontWeight: 'bold', textColor: '#1F1B16' },
  ]);

  // Row 4: Date Range
  sheetData.push([
    { value: 'วันที่ ตั้งแต่วันที่', type: String, fontWeight: 'bold', textColor: '#52525B' },
    { value: startDate, type: String, textColor: '#1F1B16' },
    { value: 'ถึงวัน', type: String, fontWeight: 'bold', textColor: '#52525B' },
    { value: endDate, type: String, textColor: '#1F1B16' },
  ]);

  // Row 5: Account Name
  sheetData.push([
    { value: 'ชื่อบัญชี', type: String, fontWeight: 'bold', textColor: '#52525B' },
    { value: 'พรรคก้าวหน้าพัฒนาชาติ', type: String, fontWeight: 'bold', textColor: '#1F1B16' },
  ]);

  // Row 6: Source / Category Note
  sheetData.push([
    { value: 'แหล่งที่มา', type: String, fontWeight: 'bold', textColor: '#52525B' },
    {
      value: 'เงินอุดหนุนรัฐ 100% + ภาษีประจำปี & ดอกเบี้ยเงินกู้',
      type: String,
      textColor: '#1F1B16',
    },
  ]);

  // Row 7: Opening Balance (Carried Forward from Previous Month)
  sheetData.push([
    { value: 'ยอดยกมาจากเดือนก่อน', type: String, fontWeight: 'bold', textColor: '#52525B' },
    {
      value: openingBalance,
      type: Number,
      format: '#,##0.00',
      fontWeight: 'bold',
      textColor: '#1F1B16',
    },
    { value: 'คงเหลือสิ้นงวด', type: String, fontWeight: 'bold', textColor: '#52525B' },
    {
      value: endingBalance,
      type: Number,
      format: '#,##0.00',
      fontWeight: 'bold',
      textColor: endingBalance >= 0 ? '#15803D' : '#C2261D',
    },
  ]);

  // Row 8: Credit Summary (เข้าบัญชี)
  sheetData.push([
    { value: 'เข้าบัญชี', type: String, fontWeight: 'bold', textColor: '#52525B' },
    { value: incomeCount, type: Number, format: '#,##0', align: 'left', textColor: '#1F1B16' },
    {
      value: 'จำนวนเงินนำเข้าบัญชีทั้งหมด',
      type: String,
      fontWeight: 'bold',
      textColor: '#52525B',
    },
    {
      value: totalIncome,
      type: Number,
      format: '#,##0.00',
      fontWeight: 'bold',
      textColor: '#15803D',
    },
  ]);

  // Row 9: Debit Summary (หักบัญชี)
  sheetData.push([
    { value: 'หักบัญชี', type: String, fontWeight: 'bold', textColor: '#52525B' },
    { value: expenseCount, type: Number, format: '#,##0', align: 'left', textColor: '#1F1B16' },
    {
      value: 'จำนวนเงินที่หักบัญชีทั้งหมด',
      type: String,
      fontWeight: 'bold',
      textColor: '#52525B',
    },
    {
      value: totalExpense,
      type: Number,
      format: '#,##0.00',
      fontWeight: 'bold',
      textColor: '#C2261D',
    },
  ]);

  // Row 10: Blank line before transaction table
  sheetData.push([null]);

  // Row 11: Table Column Headers (Separate รายรับ and รายจ่าย columns)
  const headers: Array<{ label: string; align: 'left' | 'center' | 'right' }> = [
    { label: 'วันที่', align: 'center' },
    { label: 'เวลา', align: 'center' },
    { label: 'ผู้อัพเดท', align: 'left' },
    { label: 'รายการ', align: 'left' },
    { label: 'รายรับ', align: 'right' },
    { label: 'รายจ่าย', align: 'right' },
    { label: 'คงเหลือ', align: 'right' },
    { label: 'รายละเอียด', align: 'left' },
  ];

  const headerRow: Row = headers.map((h) => ({
    value: h.label,
    type: String,
    fontWeight: 'bold',
    fontSize: 10,
    backgroundColor: '#F4F4F5',
    textColor: '#18181B',
    align: h.align,
    alignVertical: 'center',
    height: 24,
    topBorderStyle: 'thin',
    topBorderColor: headerBorderCol,
    bottomBorderStyle: 'thin',
    bottomBorderColor: headerBorderCol,
    leftBorderStyle: 'thin',
    leftBorderColor: borderCol,
    rightBorderStyle: 'thin',
    rightBorderColor: borderCol,
  }));
  sheetData.push(headerRow);

  // Row 12: Opening Balance Brought Forward Line Item
  sheetData.push([
    {
      value: startDate,
      type: String,
      align: 'center',
      alignVertical: 'top',
      backgroundColor: '#FAFAFA',
      textColor: '#52525B',
      borderStyle: 'thin',
      borderColor: borderCol,
    },
    {
      value: '00:00:00',
      type: String,
      align: 'center',
      alignVertical: 'top',
      backgroundColor: '#FAFAFA',
      textColor: '#52525B',
      borderStyle: 'thin',
      borderColor: borderCol,
    },
    {
      value: 'ระบบบัญชีอัตโนมัติ',
      type: String,
      align: 'left',
      alignVertical: 'top',
      backgroundColor: '#FAFAFA',
      textColor: '#52525B',
      borderStyle: 'thin',
      borderColor: borderCol,
    },
    {
      value: 'ยอดยกมาจากเดือนก่อนหน้า',
      type: String,
      align: 'left',
      alignVertical: 'top',
      fontWeight: 'bold',
      backgroundColor: '#FAFAFA',
      textColor: '#18181B',
      borderStyle: 'thin',
      borderColor: borderCol,
    },
    {
      value: '',
      type: String,
      align: 'right',
      alignVertical: 'top',
      backgroundColor: '#FAFAFA',
      borderStyle: 'thin',
      borderColor: borderCol,
    },
    {
      value: '',
      type: String,
      align: 'right',
      alignVertical: 'top',
      backgroundColor: '#FAFAFA',
      borderStyle: 'thin',
      borderColor: borderCol,
    },
    {
      value: openingBalance,
      type: Number,
      format: '#,##0.00',
      align: 'right',
      alignVertical: 'top',
      fontWeight: 'bold',
      backgroundColor: '#FAFAFA',
      textColor: '#18181B',
      borderStyle: 'thin',
      borderColor: borderCol,
    },
    {
      value: `เงินคงเหลือยกยอดมาจากเดือนก่อนหน้า (งวด ${monthLabel})`,
      type: String,
      align: 'left',
      alignVertical: 'top',
      wrap: true,
      backgroundColor: '#FAFAFA',
      textColor: '#52525B',
      borderStyle: 'thin',
      borderColor: borderCol,
    },
  ]);

  // Statement Transaction Rows
  statementRows.forEach(({ tx, balanceAfter, detailText }) => {
    const isInc = tx.type === 'income';
    const amt = Number(tx.amount);
    const timeFormatted =
      tx.time && tx.time.length === 5 ? `${tx.time}:00` : tx.time || '00:00:00';

    sheetData.push([
      {
        value: formatThaiShortDate(tx.date),
        type: String,
        align: 'center',
        alignVertical: 'top',
        textColor: '#18181B',
        borderStyle: 'thin',
        borderColor: borderCol,
      },
      {
        value: timeFormatted,
        type: String,
        align: 'center',
        alignVertical: 'top',
        textColor: '#52525B',
        borderStyle: 'thin',
        borderColor: borderCol,
      },
      {
        value: tx.updatedBy || 'เหรัญญิกพรรค (Admin)',
        type: String,
        align: 'left',
        alignVertical: 'top',
        wrap: true,
        textColor: '#18181B',
        borderStyle: 'thin',
        borderColor: borderCol,
      },
      {
        value: tx.title,
        type: String,
        align: 'left',
        alignVertical: 'top',
        wrap: true,
        textColor: '#18181B',
        borderStyle: 'thin',
        borderColor: borderCol,
      },
      isInc
        ? {
            value: amt,
            type: Number,
            format: '#,##0.00',
            align: 'right',
            alignVertical: 'top',
            fontWeight: 'bold',
            textColor: '#15803D',
            borderStyle: 'thin',
            borderColor: borderCol,
          }
        : {
            value: '',
            type: String,
            align: 'right',
            alignVertical: 'top',
            borderStyle: 'thin',
            borderColor: borderCol,
          },
      !isInc
        ? {
            value: amt,
            type: Number,
            format: '#,##0.00',
            align: 'right',
            alignVertical: 'top',
            fontWeight: 'bold',
            textColor: '#C2261D',
            borderStyle: 'thin',
            borderColor: borderCol,
          }
        : {
            value: '',
            type: String,
            align: 'right',
            alignVertical: 'top',
            borderStyle: 'thin',
            borderColor: borderCol,
          },
      {
        value: balanceAfter,
        type: Number,
        format: '#,##0.00',
        align: 'right',
        alignVertical: 'top',
        fontWeight: 'bold',
        textColor: balanceAfter < 0 ? '#C2261D' : '#18181B',
        borderStyle: 'thin',
        borderColor: borderCol,
      },
      {
        value: detailText,
        type: String,
        align: 'left',
        alignVertical: 'top',
        wrap: true,
        textColor: '#52525B',
        borderStyle: 'thin',
        borderColor: borderCol,
      },
    ]);
  });

  // Blank line + End of Report marker (matches reference CSV)
  sheetData.push([null]);
  sheetData.push([
    {
      value: '** สิ้นสุดรายงาน   **',
      type: String,
      fontWeight: 'bold',
      textColor: '#52525B',
    },
  ]);

  await writeXlsxFile(
    sheetData,
    {
      sheet: 'Statement',
      stickyRowsCount: 11,
      columns: [
        { width: 15 }, // วันที่
        { width: 12 }, // เวลา
        { width: 30 }, // ผู้อัพเดท
        { width: 38 }, // รายการ
        { width: 17 }, // รายรับ
        { width: 17 }, // รายจ่าย
        { width: 18 }, // คงเหลือ
        { width: 48 }, // รายละเอียด
      ],
    },
    {
      fontFamily: 'Tahoma',
      fontSize: 10,
    }
  ).toFile(`Statement-${financeMonth}.xlsx`);
}
