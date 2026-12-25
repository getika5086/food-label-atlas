// Writes a real Excel file with nothing to install. `sheets` is [{ name, head, rows, note }]; a cell is a number, a string or null.
import { crc32, deflateRawSync } from 'node:zlib';
const x = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const col = i => { let s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
const cell = (v, r, c, s = 0) => (v === null || v === undefined || v === '' ? '' : typeof v === 'number' ? `<c r="${col(c)}${r}"${s ? ` s="${s}"` : ''}><v>${v}</v></c>` : `<c r="${col(c)}${r}" t="inlineStr"${s ? ` s="${s}"` : ''}><is><t xml:space="preserve">${x(v)}</t></is></c>`);
function zip(files) {
  const parts = [], dir = []; let at = 0;
  for (const [name, text] of files) {
    const raw = Buffer.from(text), body = deflateRawSync(raw), n = Buffer.from(name), h = Buffer.alloc(26);
    h.writeUInt16LE(20, 0); h.writeUInt16LE(0x800, 2); h.writeUInt16LE(8, 4); h.writeUInt16LE(0, 6); h.writeUInt16LE(33, 8); h.writeUInt32LE(crc32(raw), 10); h.writeUInt32LE(body.length, 14); h.writeUInt32LE(raw.length, 18); h.writeUInt16LE(n.length, 22);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); h.copy(c, 6); c.writeUInt32LE(at, 42);
    parts.push(Buffer.from('504b0304', 'hex'), h, n, body); dir.push(c, n); at += 30 + n.length + body.length;
  }
  const d = Buffer.concat(dir), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(d.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, d, end]);
}
export function workbook(sheets) {
  const used = new Set(), named = sheets.map(s => { let n = s.name.replace(/[[\]:*?/\\']/g, ' ').slice(0, 31).trim(), i = 2; while (used.has(n.toLowerCase())) n = `${n.slice(0, 27)} ${i++}`; used.add(n.toLowerCase()); return { ...s, name: n }; });
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org', M = `xmlns="${NS}/spreadsheetml/2006/main"`;
  const sheet = s => {
    const top = s.note ? 2 : 1, wide = s.head.map((h, i) => Math.min(60, Math.max(9, ...[h, ...s.rows.slice(0, 300).map(r => r[i] ?? '')].map(v => String(v).length + 2))));
    const rows = [...(s.note ? [`<row r="1">${cell(s.note, 1, 0, 2)}</row>`] : []), `<row r="${top}">${s.head.map((h, i) => cell(h, top, i, 1)).join('')}</row>`, ...s.rows.map((r, j) => `<row r="${top + 1 + j}">${r.map((v, i) => cell(v, top + 1 + j, i)).join('')}</row>`)];
    return `${X}<worksheet ${M}><sheetViews><sheetView workbookViewId="0"><pane ySplit="${top}" topLeftCell="A${top + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${wide.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.join('')}</sheetData>${s.rows.length ? `<autoFilter ref="A${top}:${col(s.head.length - 1)}${top + s.rows.length}"/>` : ''}</worksheet>`;
  };
  const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml', rel = `${NS}/officeDocument/2006/relationships`;
  return zip([
    ['[Content_Types].xml', `${X}<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/>${named.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${type}.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${X}<Relationships xmlns="${NS}/package/2006/relationships"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${X}<workbook ${M} xmlns:r="${rel}"><sheets>${named.map((s, i) => `<sheet name="${x(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${X}<Relationships xmlns="${NS}/package/2006/relationships">${named.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${rel}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${named.length + 1}" Type="${rel}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${X}<styleSheet ${M}><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><i/><sz val="11"/><color rgb="FF6E625A"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFA3341F"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>`],
    ...named.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheet(s)]),
  ]);
}
