import * as XLSX from 'xlsx';
import { StudentProfile, TimeEntry } from '../types';
import { getChannelLabel } from './channels';
import { computeStudentSummary, formatHoursNumber } from './time';

function getStatusLabel(entry: TimeEntry): string {
  if (entry.status === 'approved') {
    return `อนุมัติแล้ว (${entry.signedBy || 'พี่เลี้ยง'})`;
  }
  if (entry.status === 'revision') {
    return entry.supervisorNote
      ? `ส่งกลับแก้ไข: ${entry.supervisorNote}`
      : 'ส่งกลับแก้ไข';
  }
  return 'รอพี่เลี้ยงลงนาม';
}

export function exportTimesheetToExcel(
  student: StudentProfile,
  entries: TimeEntry[]
): void {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const summary = computeStudentSummary(sorted, student.targetHours);

  const rows: (string | number)[][] = [
    ['แบบฟอร์มบันทึกการลงเวลาฝึกงาน (CoopTimeSheet)'],
    [],
    ['ชื่อ-นามสกุล นักศึกษา:', student.fullName, '', 'ยอดรวมชั่วโมงที่บันทึกแล้ว:', summary.totalHours, 'ชม.'],
    ['รหัสนักศึกษา / สาขาวิชา:', `${student.studentCode} / ${student.major}`, '', 'จำนวนวันที่ปฏิบัติงานจริง:', summary.workingDays, 'วัน'],
    ['สถานที่ฝึกงาน / หน่วยงาน:', student.company, '', 'เป้าหมายชั่วโมงฝึกงาน:', student.targetHours, 'ชม.'],
    ['ผู้ควบคุมการฝึกงาน (พี่เลี้ยง):', student.supervisorName, '', 'ความคืบหน้า:', `${summary.progressPercent}%`, ''],
    [],
    [
      'ลำดับ',
      'วันที่',
      'เวลาเข้างาน',
      'เวลาเลิกงาน',
      'พักเที่ยง (ชม.)',
      'รวมชั่วโมงทำงาน',
      'งานที่ปฏิบัติ / รายละเอียดกิจกรรม',
      'ช่องทาง',
      'สถานะ / ลายเซ็นผู้ควบคุมงาน',
    ],
  ];

  sorted.forEach((entry, idx) => {
    rows.push([
      idx + 1,
      entry.date,
      entry.checkIn,
      entry.checkOut,
      entry.lunchHours,
      entry.totalHours,
      entry.activities,
      getChannelLabel(entry.channel),
      getStatusLabel(entry),
    ]);
  });

  rows.push([
    '',
    '',
    '',
    '',
    'รวมชั่วโมงทั้งหมด',
    summary.totalHours,
    'ชั่วโมง',
    '',
    `อนุมัติแล้ว ${formatHoursNumber(summary.approvedHours)} ชม.`,
  ]);

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 8 },
    { wch: 14 },
    { wch: 12 },
    { wch: 12 },
    { wch: 14 },
    { wch: 16 },
    { wch: 48 },
    { wch: 14 },
    { wch: 26 },
  ];

  const wb = XLSX.utils.book_new();
  const safeSheetName = (student.studentCode || 'Timesheet').slice(0, 31);
  XLSX.utils.book_append_sheet(wb, ws, safeSheetName);

  const filename = `timesheet_${student.studentCode || 'student'}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, filename);
}

export function exportTimesheetToCsv(
  student: StudentProfile,
  entries: TimeEntry[]
): void {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const summary = computeStudentSummary(sorted, student.targetHours);

  const escapeCsv = (val: string | number): string => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines: string[] = [
    ['แบบฟอร์มบันทึกการลงเวลาฝึกงาน'].map(escapeCsv).join(','),
    ['ชื่อ-นามสกุล นักศึกษา', student.fullName, 'รหัสนักศึกษา', student.studentCode, 'สาขาวิชา', student.major].map(escapeCsv).join(','),
    ['สถานที่ฝึกงาน', student.company, 'ผู้ควบคุมงาน', student.supervisorName, 'เป้าหมาย (ชม.)', student.targetHours].map(escapeCsv).join(','),
    '',
    [
      'ลำดับ',
      'วันที่',
      'เวลาเข้างาน',
      'เวลาเลิกงาน',
      'พักเที่ยง (ชม.)',
      'รวมชั่วโมงทำงาน',
      'งานที่ปฏิบัติ / รายละเอียดกิจกรรม',
      'ช่องทาง',
      'สถานะ / ลายเซ็นผู้ควบคุมงาน',
    ].map(escapeCsv).join(','),
  ];

  sorted.forEach((entry, idx) => {
    lines.push(
      [
        idx + 1,
        entry.date,
        entry.checkIn,
        entry.checkOut,
        entry.lunchHours,
        entry.totalHours,
        entry.activities,
        getChannelLabel(entry.channel),
        getStatusLabel(entry),
      ]
        .map(escapeCsv)
        .join(',')
    );
  });

  lines.push(
    ['', '', '', '', 'รวมชั่วโมงทั้งหมด', summary.totalHours, 'ชั่วโมง', '', '']
      .map(escapeCsv)
      .join(',')
  );

  // Add UTF-8 BOM so Thai characters open cleanly in Microsoft Excel
  const bom = '\uFEFF';
  const blob = new Blob([bom + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `timesheet_${student.studentCode || 'student'}_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
