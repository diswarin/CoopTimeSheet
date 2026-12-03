/**
 * Google Apps Script Bridge สำหรับ CoopTimeSheet (รองรับ 3 ช่องทาง: Web Portal, LINE OA, Discord)
 * วิธีติดตั้ง:
 * 1. เปิด Google Sheets ที่ต้องการเชื่อมต่อ
 * 2. ไปที่เมนู Extensions (ส่วนขยาย) > Apps Script
 * 3. ลบโค้ดเดิมทั้งหมด แล้ววางโค้ดนี้ลงไป กด Save (บันทึก)
 * 4. (ตัวเลือกเสริมสำหรับรับ LINE OA Webhook บน Apps Script โดยตรง):
 *    ไปที่ Project Settings > Script Properties เพิ่ม key: LINE_CHANNEL_ACCESS_TOKEN
 * 5. กด Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone)
 * 6. นำ Web app URL ไปใส่ในหน้าตั้งค่าของ Web Portal หรือ Bot Server (และ LINE Webhook URL)
 * 7. ใช้งานฟรีบน AppSheet: รีเฟรชชีต แล้วเลือกเมนู CoopTimeSheet > เตรียมสมุด AppSheet
 *    จากนั้นในสมุดใหม่เลือก ส่วนขยาย > AppSheet > Create an app
 *    อย่ากด Deploy ที่เริ่มคิดเงิน ช่วงทดสอบใช้ฟรีได้สูงสุด 10 คน
 */

var APPSHEET_BOOK_KEY = 'APPSHEET_SPREADSHEET_ID';

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('CoopTimeSheet')
    .addItem('เตรียมสมุด AppSheet (ฟรี)', 'prepareAppSheetWorkbook')
    .addToUi();
}

function prepareAppSheetWorkbook() {
  var source = SpreadsheetApp.getActiveSpreadsheet();
  var book = getOrCreateAppSheetBook_(source);
  refreshAppSheetBook_(source, book);
  var url = book.getUrl();
  var html = HtmlService.createHtmlOutput(
    '<div style="font-family:sans-serif;font-size:13px;line-height:1.5">' +
      '<p>สมุดตารางสำหรับ AppSheet พร้อมแล้ว มีเฉพาะชีต <b>นักศึกษา</b> และ <b>บันทึกเวลา</b> หัวตารางอยู่แถวที่ 1</p>' +
      '<p><a href="' + url + '" target="_blank">เปิดสมุด AppSheet</a></p>' +
      '<ol>' +
        '<li>ในสมุดนั้นเลือก <b>ส่วนขยาย &gt; AppSheet &gt; Create an app</b></li>' +
        '<li>ตั้งคอลัมน์ รหัสนักศึกษา ในชีตบันทึกเวลาให้ชี้ไปที่ตารางนักศึกษา</li>' +
        '<li>อย่ากดปุ่ม Deploy ที่เริ่มเสียเงิน ช่วงทดสอบใช้ฟรีได้สูงสุด 10 คน</li>' +
        '<li>ถ้าจะใช้ถาวรแบบไม่ซื้อไลเซนส์ เปิด Settings &gt; Information &gt; Personal use only ได้ 3 คน</li>' +
      '</ol>' +
    '</div>'
  ).setWidth(480).setHeight(300);
  SpreadsheetApp.getUi().showModalDialog(html, 'AppSheet ฟรี');
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function sanitizeSheetName(rawName) {
  var cleaned = String(rawName || 'Student')
    .replace(/[\\\/\?\*\[\]:]/g, '_')
    .trim();
  if (cleaned.length > 95) {
    cleaned = cleaned.substring(0, 95);
  }
  return cleaned || 'Student';
}

function getStudentSheetName(student) {
  var code = student.studentCode ? String(student.studentCode).trim() : '';
  var name = student.fullName ? String(student.fullName).trim() : '';
  if (code && name) {
    return sanitizeSheetName(code + '_' + name);
  }
  return sanitizeSheetName(code || name || student.id || 'บันทึกเวลาฝึกงาน');
}

function channelToLabel(ch) {
  if (ch === 'line' || ch === 'LINE OA') return 'LINE OA';
  if (ch === 'discord' || ch === 'Discord') return 'Discord';
  return 'Web Portal';
}

function labelToChannel(label) {
  var s = String(label || '').toLowerCase();
  if (s.indexOf('line') !== -1) return 'line';
  if (s.indexOf('discord') !== -1) return 'discord';
  return 'web';
}

function formatTimeCell(val, tz) {
  if (val instanceof Date) {
    return Utilities.formatDate(val, tz, 'HH:mm');
  }
  return String(val || '');
}

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : 'ping';
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === 'ping') {
      return jsonResponse({
        ok: true,
        message: 'เชื่อมต่อ Google Apps Script สำเร็จ (รองรับ Web Portal, LINE OA, Discord)',
        spreadsheetName: ss.getName(),
        spreadsheetUrl: ss.getUrl(),
        timestamp: new Date().toISOString()
      });
    }

    if (action === 'listStudents') {
      var master = ss.getSheetByName('สรุปรวมนักศึกษา');
      if (!master) {
        return jsonResponse({ ok: true, students: [], spreadsheetUrl: ss.getUrl() });
      }
      var lastRow = master.getLastRow();
      if (lastRow < 2) {
        return jsonResponse({ ok: true, students: [], spreadsheetUrl: ss.getUrl() });
      }
      var values = master.getRange(2, 1, lastRow - 1, 11).getValues();
      var students = values.map(function (row) {
        return {
          studentCode: row[0],
          fullName: row[1],
          major: row[2],
          company: row[3],
          supervisorName: row[4],
          totalHours: Number(row[5]) || 0,
          workingDays: Number(row[6]) || 0,
          targetHours: Number(row[7]) || 0,
          lastSyncedAt: row[8],
          lineUserId: row[9] || '',
          discordUserId: row[10] || ''
        };
      });
      return jsonResponse({ ok: true, students: students, spreadsheetUrl: ss.getUrl() });
    }

    if (action === 'pull') {
      var tabName = e.parameter.sheetName || '';
      var sheet = tabName ? ss.getSheetByName(tabName) : ss.getSheets()[0];
      if (!sheet) {
        return jsonResponse({ ok: false, error: 'ไม่พบชีตที่ระบุ: ' + tabName });
      }

      var fullName = sheet.getRange('C3').getValue();
      var studentCodeMajor = String(sheet.getRange('C4').getValue() || '');
      var company = sheet.getRange('C5').getValue();
      var supervisorName = sheet.getRange('C6').getValue();
      var targetHours = Number(sheet.getRange('G5').getValue()) || 240;

      var lastRow = sheet.getLastRow();
      var rows = [];
      if (lastRow >= 11) {
        var dataRange = sheet.getRange(10, 1, lastRow - 10, 9).getValues();
        for (var i = 0; i < dataRange.length; i++) {
          var r = dataRange[i];
          if (!r[1] && !r[2] && !r[3]) continue;
          if (String(r[0]).indexOf('รวม') !== -1) break;
          rows.push({
            order: r[0],
            date: r[1] instanceof Date
              ? Utilities.formatDate(r[1], ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd')
              : String(r[1]),
            checkIn: formatTimeCell(r[2], ss.getSpreadsheetTimeZone()),
            checkOut: formatTimeCell(r[3], ss.getSpreadsheetTimeZone()),
            lunchHours: Number(r[4]) || 0,
            totalHours: Number(r[5]) || 0,
            activities: String(r[6] || ''),
            channel: labelToChannel(r[7]),
            approvalText: String(r[8] || '')
          });
        }
      }

      return jsonResponse({
        ok: true,
        sheetName: sheet.getName(),
        spreadsheetUrl: ss.getUrl(),
        profile: {
          fullName: String(fullName || ''),
          studentCodeMajor: studentCodeMajor,
          company: String(company || ''),
          supervisorName: String(supervisorName || ''),
          targetHours: targetHours
        },
        entries: rows
      });
    }

    return jsonResponse({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.toString() });
  }
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents || '{}');
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    // Direct LINE OA Messaging API Webhook support
    if (body && Array.isArray(body.events)) {
      handleLineWebhookEvents(ss, body.events);
      return jsonResponse({ ok: true, handled: body.events.length });
    }

    var action = body.action || 'syncStudent';

    if (action === 'ping') {
      return jsonResponse({
        ok: true,
        message: 'เชื่อมต่อ Google Apps Script สำเร็จ (รองรับ 3 ช่องทาง)',
        spreadsheetName: ss.getName(),
        spreadsheetUrl: ss.getUrl(),
        timestamp: new Date().toISOString()
      });
    }

    if (action === 'syncStudent') {
      var student = body.student;
      var entries = body.entries || [];
      if (!student) {
        return jsonResponse({ ok: false, error: 'Missing student payload' });
      }
      var sheetName = writeStudentSheet(ss, student, entries);
      updateMasterSheet(ss, student, entries);
      var appSheetUrl = syncAppSheetBook_(ss);
      return jsonResponse({
        ok: true,
        message: 'ซิงค์ข้อมูลขึ้น Google Sheets เรียบร้อยแล้ว',
        sheetName: sheetName,
        spreadsheetUrl: ss.getUrl(),
        appSheetUrl: appSheetUrl,
        syncedRows: entries.length,
        timestamp: new Date().toISOString()
      });
    }

    if (action === 'syncAll') {
      var list = body.students || [];
      var syncedCount = 0;
      for (var i = 0; i < list.length; i++) {
        var item = list[i];
        writeStudentSheet(ss, item.student, item.entries || []);
        updateMasterSheet(ss, item.student, item.entries || []);
        syncedCount++;
      }
      var appSheetUrl = syncAppSheetBook_(ss);
      return jsonResponse({
        ok: true,
        message: 'ซิงค์ข้อมูลนักศึกษาทั้งหมด ' + syncedCount + ' คนเรียบร้อยแล้ว',
        spreadsheetUrl: ss.getUrl(),
        appSheetUrl: appSheetUrl,
        syncedStudents: syncedCount,
        timestamp: new Date().toISOString()
      });
    }

    return jsonResponse({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.toString() });
  }
}

function writeStudentSheet(ss, student, entries) {
  var sheetName = getStudentSheetName(student);
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  sheet.clear();

  // Title banner (9 columns A:I)
  sheet.getRange('A1:I1').merge()
    .setValue('แบบฟอร์มบันทึกการลงเวลาฝึกงาน (Web Portal • LINE OA • Discord)')
    .setFontSize(14)
    .setFontWeight('bold')
    .setFontColor('#FFFFFF')
    .setBackground('#0F766E')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');
  sheet.setRowHeight(1, 36);

  var headerRows = [
    ['ข้อมูลส่วนหัวเอกสาร', '', '', '', 'สรุปภาพรวมการฝึกงาน', '', '', '', ''],
    ['ชื่อ-นามสกุล นักศึกษา:', '', student.fullName || '', '', 'ยอดรวมชั่วโมงที่บันทึกแล้ว:', '', '', '', ''],
    ['รหัสนักศึกษา / สาขาวิชา:', '', (student.studentCode || '') + ' / ' + (student.major || ''), '', 'จำนวนวันที่ปฏิบัติงานจริง:', '', '', '', ''],
    ['สถานที่ฝึกงาน / หน่วยงาน:', '', student.company || '', '', 'เป้าหมายชั่วโมงฝึกงาน:', '', Number(student.targetHours) || 240, 'ชม.', ''],
    ['ผู้ควบคุมการฝึกงาน (พี่เลี้ยง):', '', student.supervisorName || '', '', 'เปอร์เซ็นต์ความคืบหน้า:', '', '', '', '']
  ];

  sheet.getRange(2, 1, 5, 9).setValues(headerRows);
  sheet.getRange('A2:D2').merge().setBackground('#E2E8F0').setFontWeight('bold');
  sheet.getRange('E2:I2').merge().setBackground('#CCFBF1').setFontWeight('bold').setFontColor('#115E59');

  for (var r = 3; r <= 6; r++) {
    sheet.getRange(r, 1, 1, 2).merge().setFontWeight('bold').setBackground('#F8FAFC');
    sheet.getRange(r, 3, 1, 2).merge();
    sheet.getRange(r, 5, 1, 2).merge().setFontWeight('bold').setBackground('#F0FDFA');
  }

  var startDataRow = 10;
  var endDataRow = startDataRow + Math.max(entries.length, 1) - 1;
  var totalRow = endDataRow + 1;

  sheet.getRange('G3').setFormula('=SUM(F' + startDataRow + ':F' + endDataRow + ')').setNumberFormat('0.00');
  sheet.getRange('H3').setValue('ชม.');
  sheet.getRange('G4').setFormula('=COUNTIF(F' + startDataRow + ':F' + endDataRow + ', ">0")').setNumberFormat('0');
  sheet.getRange('H4').setValue('วัน');
  sheet.getRange('G5').setNumberFormat('0');
  sheet.getRange('G6').setFormula('=IF(G5>0, G3/G5, 0)').setNumberFormat('0.0%').setFontWeight('bold').setFontColor('#0F766E');

  var columns = [
    'ลำดับ',
    'วันที่',
    'เวลาเข้างาน',
    'เวลาเลิกงาน',
    'พักเที่ยง (ชม.)',
    'รวมชั่วโมงทำงาน',
    'งานที่ปฏิบัติ / รายละเอียดกิจกรรม',
    'ช่องทาง',
    'สถานะ / ลายเซ็นผู้ควบคุมงาน'
  ];
  sheet.getRange(9, 1, 1, 9).setValues([columns])
    .setFontWeight('bold')
    .setFontColor('#FFFFFF')
    .setBackground('#1E293B')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');
  sheet.setRowHeight(9, 28);

  if (entries.length > 0) {
    var sorted = entries.slice().sort(function (a, b) {
      return String(a.date).localeCompare(String(b.date));
    });

    var rowsData = [];
    for (var i = 0; i < sorted.length; i++) {
      var item = sorted[i];
      var rowNum = startDataRow + i;
      var statusText = item.checkOut ? 'รอพี่เลี้ยงลงนาม' : 'กำลังปฏิบัติงาน';
      if (item.status === 'approved') {
        statusText = 'อนุมัติแล้ว (' + (item.signedBy || student.supervisorName || 'พี่เลี้ยง') + ')';
      } else if (item.status === 'revision') {
        statusText = 'ส่งกลับแก้ไข' + (item.supervisorNote ? ': ' + item.supervisorNote : '');
      }

      rowsData.push([
        i + 1,
        item.date || '',
        item.checkIn || '',
        item.checkOut || '',
        Number(item.lunchHours) || 0,
        '=IF(AND(C' + rowNum + '<>"",D' + rowNum + '<>""), MAX(0, (TIMEVALUE(D' + rowNum + ')-TIMEVALUE(C' + rowNum + '))*24 - E' + rowNum + '), 0)',
        item.activities || '',
        channelToLabel(item.channel),
        statusText
      ]);
    }

    sheet.getRange(startDataRow, 1, rowsData.length, 9).setValues(rowsData);
    sheet.getRange(startDataRow, 1, rowsData.length, 1).setHorizontalAlignment('center');
    sheet.getRange(startDataRow, 2, rowsData.length, 3).setHorizontalAlignment('center');
    sheet.getRange(startDataRow, 5, rowsData.length, 2).setNumberFormat('0.00').setHorizontalAlignment('right');
    sheet.getRange(startDataRow, 7, rowsData.length, 1).setWrap(true);
    sheet.getRange(startDataRow, 8, rowsData.length, 1).setHorizontalAlignment('center');
    sheet.getRange(startDataRow, 9, rowsData.length, 1).setWrap(true);
  } else {
    sheet.getRange(startDataRow, 1, 1, 9).setValues([[1, '', '', '', 1, 0, 'ยังไม่มีรายการลงเวลา', 'Web Portal', '']]);
  }

  sheet.getRange(totalRow, 1, 1, 5).merge()
    .setValue('รวมชั่วโมงทำงานทั้งหมด')
    .setHorizontalAlignment('right')
    .setFontWeight('bold')
    .setBackground('#F1F5F9');
  sheet.getRange(totalRow, 6)
    .setFormula('=SUM(F' + startDataRow + ':F' + endDataRow + ')')
    .setNumberFormat('0.00')
    .setFontWeight('bold')
    .setBackground('#CCFBF1')
    .setFontColor('#0F766E');
  sheet.getRange(totalRow, 7, 1, 3).merge()
    .setValue('ชั่วโมง')
    .setFontWeight('bold')
    .setBackground('#F1F5F9');

  sheet.getRange(9, 1, totalRow - 8, 9).setBorder(true, true, true, true, true, true, '#CBD5E1', SpreadsheetApp.BorderStyle.SOLID);
  sheet.getRange(2, 1, 5, 9).setBorder(true, true, true, true, true, true, '#CBD5E1', SpreadsheetApp.BorderStyle.SOLID);

  var widths = [60, 110, 95, 95, 100, 115, 300, 105, 195];
  for (var c = 0; c < widths.length; c++) {
    sheet.setColumnWidth(c + 1, widths[c]);
  }
  sheet.setFrozenRows(9);

  return sheetName;
}

function updateMasterSheet(ss, student, entries) {
  var masterName = 'สรุปรวมนักศึกษา';
  var master = ss.getSheetByName(masterName);
  if (!master) {
    master = ss.insertSheet(masterName, 0);
    master.getRange(1, 1, 1, 11).setValues([[
      'รหัสนักศึกษา',
      'ชื่อ-นามสกุล',
      'สาขาวิชา',
      'สถานที่ฝึกงาน',
      'ผู้ควบคุมงาน',
      'ชั่วโมงสะสม',
      'จำนวนวัน',
      'เป้าหมาย (ชม.)',
      'อัปเดตล่าสุด',
      'LINE User ID',
      'Discord User ID'
    ]]).setFontWeight('bold').setFontColor('#FFFFFF').setBackground('#0F766E');
    master.setFrozenRows(1);
  }

  var totalHours = 0;
  var uniqueDays = {};
  for (var i = 0; i < entries.length; i++) {
    var h = Number(entries[i].totalHours) || 0;
    totalHours += h;
    if (entries[i].date && h > 0) {
      uniqueDays[entries[i].date] = true;
    }
  }

  var rowValues = [
    student.studentCode || student.id,
    student.fullName || '',
    student.major || '',
    student.company || '',
    student.supervisorName || '',
    Number(totalHours.toFixed(2)),
    Object.keys(uniqueDays).length,
    Number(student.targetHours) || 240,
    Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm:ss'),
    student.lineUserId || '',
    student.discordUserId || ''
  ];

  var lastRow = master.getLastRow();
  var targetRow = -1;
  if (lastRow >= 2) {
    var codes = master.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var r = 0; r < codes.length; r++) {
      if (codeKey(codes[r][0]) === codeKey(rowValues[0])) {
        targetRow = r + 2;
        break;
      }
    }
  }
  if (targetRow === -1) {
    targetRow = Math.max(lastRow + 1, 2);
  }
  master.getRange(targetRow, 1).setNumberFormat('@');
  master.getRange(targetRow, 1, 1, 11).setValues([rowValues]);
}

function getOrCreateAppSheetBook_(source) {
  var props = PropertiesService.getScriptProperties();
  var existingId = props.getProperty(APPSHEET_BOOK_KEY);
  if (existingId) {
    try {
      return SpreadsheetApp.openById(existingId);
    } catch (err) {
      props.deleteProperty(APPSHEET_BOOK_KEY);
    }
  }
  var book = SpreadsheetApp.create(source.getName() + ' · AppSheet');
  props.setProperty(APPSHEET_BOOK_KEY, book.getId());
  return book;
}

function syncAppSheetBook_(source) {
  var id = PropertiesService.getScriptProperties().getProperty(APPSHEET_BOOK_KEY);
  if (!id) return '';
  try {
    var book = SpreadsheetApp.openById(id);
    refreshAppSheetBook_(source, book);
    return book.getUrl();
  } catch (err) {
    return '';
  }
}

function refreshAppSheetBook_(source, book) {
  writeAppSheetStudents_(book, readMasterStudents_(source));
  writeAppSheetEntries_(book, readFormEntries_(source));
}

function readMasterStudents_(source) {
  var master = source.getSheetByName('สรุปรวมนักศึกษา');
  if (!master || master.getLastRow() < 2) return [];
  return master.getRange(2, 1, master.getLastRow() - 1, 11).getValues().filter(function (row) {
    return String(row[0] || '').trim() && String(row[1] || '').trim();
  }).map(function (row) {
    return [row[0], row[1], row[2], row[3], row[4], Number(row[7]) || 240];
  });
}

function readFormEntries_(source) {
  var rows = [];
  var sheets = source.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    var sheet = sheets[i];
    if (sheet.getName() === 'สรุปรวมนักศึกษา') continue;
    if (String(sheet.getRange('B9').getValue()) !== 'วันที่') continue;
    var code = String(sheet.getRange('C4').getValue() || '').split(' / ')[0].trim();
    if (!code) {
      var name = sheet.getName();
      code = name.indexOf('_') > 0 ? name.split('_')[0] : name;
    }
    var lastRow = sheet.getLastRow();
    if (lastRow < 10) continue;
    var values = sheet.getRange(10, 1, lastRow - 9, 9).getValues();
    for (var r = 0; r < values.length; r++) {
      var item = values[r];
      var activity = String(item[6] || '');
      if (!item[1] && !item[2]) continue;
      if (activity.indexOf('ยังไม่มีรายการลงเวลา') !== -1) continue;
      var dateText = item[1] instanceof Date
        ? Utilities.formatDate(item[1], source.getSpreadsheetTimeZone(), 'yyyy-MM-dd')
        : String(item[1] || '');
      var checkIn = formatTimeCell(item[2], source.getSpreadsheetTimeZone());
      var checkOut = formatTimeCell(item[3], source.getSpreadsheetTimeZone());
      rows.push([
        String(code).trim() + '-' + dateText + '-' + String(checkIn).replace(':', ''),
        code,
        dateText,
        checkIn,
        checkOut,
        Number(item[4]) || 0,
        activity,
        item[7] || 'Web Portal',
        item[8] || 'รอพี่เลี้ยงลงนาม'
      ]);
    }
  }
  return rows;
}

function writeAppSheetStudents_(book, rows) {
  var sheet = book.getSheetByName('นักศึกษา') || book.insertSheet('นักศึกษา');
  var headers = ['รหัสนักศึกษา', 'ชื่อ-นามสกุล', 'สาขาวิชา', 'สถานที่ฝึกงาน', 'ผู้ควบคุมงาน', 'เป้าหมายชั่วโมง'];
  sheet.clear();
  sheet.getRange(1, 1, 1, headers.length).setValues([headers])
    .setFontWeight('bold').setFontColor('#FFFFFF').setBackground('#0F766E');
  if (rows.length) {
    sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
    sheet.getRange(2, 1, rows.length, 1).setNumberFormat('@');
  }
  sheet.setFrozenRows(1);
  sheet.setColumnWidth(1, 140);
  sheet.setColumnWidth(2, 220);
}

function writeAppSheetEntries_(book, rows) {
  var sheet = book.getSheetByName('บันทึกเวลา') || book.insertSheet('บันทึกเวลา');
  var headers = ['รหัสรายการ', 'รหัสนักศึกษา', 'วันที่', 'เวลาเข้างาน', 'เวลาเลิกงาน', 'พักเที่ยง', 'ชั่วโมงทำงาน', 'งานที่ปฏิบัติ', 'ช่องทาง', 'สถานะ'];
  var existing = readExistingAppSheetEntries_(sheet);
  var incoming = {};
  for (var n = 0; n < rows.length; n++) incoming[rows[n][0]] = true;
  var byId = {};
  for (var i = 0; i < existing.length; i++) {
    if (!incoming[existing[i][0]]) byId[existing[i][0]] = existing[i];
  }
  for (var j = 0; j < rows.length; j++) byId[rows[j][0]] = rows[j];
  var merged = Object.keys(byId).map(function (key) { return byId[key]; });
  sheet.clear();
  sheet.getRange(1, 1, 1, headers.length).setValues([headers])
    .setFontWeight('bold').setFontColor('#FFFFFF').setBackground('#1E293B');
  if (merged.length) {
    var body = merged.map(function (row) {
      return [row[0], row[1], row[2], row[3], row[4], row[5], '', row[6], row[7], row[8]];
    });
    sheet.getRange(2, 1, body.length, headers.length).setValues(body);
    sheet.getRange(2, 2, body.length, 1).setNumberFormat('@');
  }
  sheet.getRange('G2').setFormula(
    '=ARRAYFORMULA(IF(A2:A="","",IF((D2:D<>"")*(E2:E<>""),ROUND(IF(IFERROR((TIMEVALUE(E2:E)-TIMEVALUE(D2:D))*24-N(F2:F),0)<0,0,IFERROR((TIMEVALUE(E2:E)-TIMEVALUE(D2:D))*24-N(F2:F),0)),2),0)))'
  );
  sheet.setFrozenRows(1);
  sheet.setColumnWidth(8, 280);
  var leftover = book.getSheetByName('Sheet1') || book.getSheetByName('ชีต1');
  if (leftover && book.getSheets().length > 1) book.deleteSheet(leftover);
}

function readExistingAppSheetEntries_(sheet) {
  if (!sheet || sheet.getLastRow() < 2) return [];
  var values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 10).getValues();
  var rows = [];
  for (var i = 0; i < values.length; i++) {
    var row = values[i];
    if (!row[0] || !row[1]) continue;
    rows.push([row[0], row[1], row[2], row[3], row[4], row[5], row[7], row[8], row[9]]);
  }
  return rows;
}

function codeKey(value) {
  var text = String(value == null ? '' : value).trim();
  if (/^\d+$/.test(text)) {
    var stripped = text.replace(/^0+/, '');
    return stripped || '0';
  }
  return text.toLowerCase();
}

// ---------- Direct LINE OA Webhook Handler (Optional No-Server Mode) ----------
function handleLineWebhookEvents(ss, events) {
  var token = PropertiesService.getScriptProperties().getProperty('LINE_CHANNEL_ACCESS_TOKEN');
  var props = PropertiesService.getScriptProperties();

  for (var i = 0; i < events.length; i++) {
    var ev = events[i];
    if (ev.type !== 'message' || !ev.message || ev.message.type !== 'text') continue;
    var userId = ev.source && ev.source.userId ? ev.source.userId : '';
    var text = String(ev.message.text || '').trim();
    var replyText = processDirectLineCommand(ss, props, userId, text);

    if (token && ev.replyToken) {
      UrlFetchApp.fetch('https://api.line.me/v2/bot/message/reply', {
        method: 'post',
        contentType: 'application/json',
        headers: { Authorization: 'Bearer ' + token },
        payload: JSON.stringify({
          replyToken: ev.replyToken,
          messages: [{ type: 'text', text: replyText }]
        }),
        muteHttpExceptions: true
      });
    }
  }
}

function processDirectLineCommand(ss, props, lineUserId, text) {
  var tz = ss.getSpreadsheetTimeZone();
  var now = new Date();
  var today = Utilities.formatDate(now, tz, 'yyyy-MM-dd');
  var hhmm = Utilities.formatDate(now, tz, 'HH:mm');

  var linkMatch = /^(?:ผูกบัญชี|link)\s+(\S+)/i.exec(text);
  if (linkMatch) {
    var code = linkMatch[1].trim();
    props.setProperty('LINE_LINK_' + lineUserId, code);
    return '✅ ผูกบัญชี LINE กับรหัสนักศึกษา ' + code + ' เรียบร้อยแล้ว\nพิมพ์ "เข้างาน" เพื่อเริ่มลงเวลา';
  }

  var studentCode = props.getProperty('LINE_LINK_' + lineUserId);
  if (!studentCode) {
    return '👋 กรุณาผูกบัญชีก่อนใช้งาน\nพิมพ์: ผูกบัญชี <รหัสนักศึกษา>\n(เช่น ผูกบัญชี 65011024)';
  }

  var sheet = findSheetByStudentCode(ss, studentCode);
  if (!sheet) {
    return '⚠️ ยังไม่พบแท็บข้อมูลของรหัส ' + studentCode + ' ใน Google Sheets กรุณาซิงค์ข้อมูลจาก Web Portal อย่างน้อย 1 ครั้งก่อน';
  }

  if (/^(?:เข้างาน|checkin|in)$/i.test(text)) {
    props.setProperty('LINE_SHIFT_' + lineUserId, JSON.stringify({ date: today, checkIn: hhmm }));
    return '🟢 ลงเวลาเข้างานผ่าน LINE OA สำเร็จ\nรหัส: ' + studentCode + '\nวันที่: ' + today + '\nเวลาเข้า: ' + hhmm + ' น.';
  }

  var outMatch = /^(?:ออกงาน|checkout|out)(?:\s+([\s\S]+))?$/i.exec(text);
  if (outMatch) {
    var rawShift = props.getProperty('LINE_SHIFT_' + lineUserId);
    if (!rawShift) {
      return '⚠️ ยังไม่มีการลงเวลาเข้างาน กรุณาพิมพ์ "เข้างาน" หรือใช้คำสั่ง "ลงเวลา 08:30-17:30 1 รายละเอียดงาน"';
    }
    var shift = JSON.parse(rawShift);
    var activities = (outMatch[1] || 'ปฏิบัติงานฝึกงานประจำวัน').trim();
    appendDirectRowToSheet(sheet, shift.date, shift.checkIn, hhmm, 1, activities, 'LINE OA');
    props.deleteProperty('LINE_SHIFT_' + lineUserId);
    return '🟡 ลงเวลาออกงานผ่าน LINE OA สำเร็จ\nเข้า-ออก: ' + shift.checkIn + ' - ' + hhmm + '\nงาน: ' + activities;
  }

  var logMatch = /^(?:ลงเวลา|log)\s+(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})(?:\s+([\s\S]+))?$/i.exec(text);
  if (logMatch) {
    var activitiesLog = (logMatch[3] || 'ปฏิบัติงานฝึกงานประจำวัน').trim();
    appendDirectRowToSheet(sheet, today, logMatch[1], logMatch[2], 1, activitiesLog, 'LINE OA');
    return '✅ บันทึกเวลาผ่าน LINE OA สำเร็จ\nเวลา: ' + logMatch[1] + ' - ' + logMatch[2] + '\nงาน: ' + activitiesLog;
  }

  if (/^(?:สรุป|status)$/i.test(text)) {
    var totalHours = sheet.getRange('G3').getValue();
    var days = sheet.getRange('G4').getValue();
    return '📊 สรุปชั่วโมงฝึกงาน (' + studentCode + ')\nสะสมแล้ว: ' + totalHours + ' ชม.\nปฏิบัติงาน: ' + days + ' วัน';
  }

  return '📌 คำสั่ง LINE OA:\n• ผูกบัญชี <รหัสนักศึกษา>\n• เข้างาน\n• ออกงาน <รายละเอียดงาน>\n• ลงเวลา 08:30-17:30 <รายละเอียดงาน>\n• สรุป';
}

function findSheetByStudentCode(ss, studentCode) {
  var sheets = ss.getSheets();
  for (var i = 0; i < sheets.length; i++) {
    if (sheets[i].getName().indexOf(studentCode) === 0) {
      return sheets[i];
    }
  }
  return null;
}

function appendDirectRowToSheet(sheet, dateStr, checkIn, checkOut, lunchHours, activities, channelLabel) {
  var lastRow = sheet.getLastRow();
  var insertAt = Math.max(lastRow, 10);
  var seq = insertAt - 9;
  sheet.insertRowBefore(insertAt);
  sheet.getRange(insertAt, 1, 1, 9).setValues([[
    seq,
    dateStr,
    checkIn,
    checkOut,
    lunchHours,
    '=IF(AND(C' + insertAt + '<>"",D' + insertAt + '<>""), MAX(0, (TIMEVALUE(D' + insertAt + ')-TIMEVALUE(C' + insertAt + '))*24 - E' + insertAt + '), 0)',
    activities,
    channelLabel,
    'รอพี่เลี้ยงลงนาม'
  ]]);
}
