/**
 * 把 PRD.md 转成 PRD.docx(由 Markdown 自动生成,不再手写内容)
 * 支持:#/##/### 标题、> 引用、| 表格、- 列表、```代码块、--- 分隔线、**粗体**、`行内代码`、[文本](链接)
 *   node scripts/build-docx.js
 */
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel,
  Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType, VerticalAlign,
} = require('docx');

const root = path.join(__dirname, '..');
const md = fs.readFileSync(path.join(root, 'PRD.md'), 'utf8');
const lines = md.split(/\r?\n/);

// ---------- inline 解析:**bold** / `code` / [text](url) ----------
function runs(text, opts = {}) {
  if (text == null) text = '';
  text = String(text);
  const parts = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let last = 0, m;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) parts.push({ t: text.slice(last, m.index) });
    const tok = m[0];
    if (tok.startsWith('**')) parts.push({ t: tok.slice(2, -2), bold: true });
    else if (tok.startsWith('`')) parts.push({ t: tok.slice(1, -1), code: true });
    else parts.push({ t: tok.replace(/^\[/, '').replace(/\]\(.*\)$/, ''), link: true });
    last = m.index + tok.length;
  }
  if (last < text.length) parts.push({ t: text.slice(last) });
  return parts.map((p) => new TextRun({
    text: p.t,
    bold: p.bold || !!opts.bold,
    italics: !!opts.italics,
    color: p.link ? 'B03A2E' : p.code ? '7A3E1D' : undefined,
    font: p.code ? 'Consolas' : undefined,
  }));
}

const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: runs(t), spacing: { before: 360, after: 160 } });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: runs(t), spacing: { before: 280, after: 120 } });
const H3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: runs(t), spacing: { before: 200, after: 100 } });
const P = (t, o = {}) => new Paragraph({ children: runs(t, o), spacing: { after: 120 } });
const B = (t) => new Paragraph({ children: runs(t), bullet: { level: 0 }, spacing: { after: 60 } });
const QUOTE = (t) => new Paragraph({ children: runs(t, { italics: true }), spacing: { after: 40 }, indent: { left: 240 } });
const CODE = (code) => code.map((l) => new Paragraph({
  children: [new TextRun({ text: l || ' ', font: 'Consolas', size: 18, color: '333333' })],
  spacing: { after: 0 }, indent: { left: 240 }, shading: { type: ShadingType.CLEAR, fill: 'F7F7F7' },
}));
const SPACER = () => new Paragraph({ children: [], spacing: { after: 80 } });

function mkTable(headerRow, dataRows) {
  const headers = headerRow.map((s) => s.trim());
  const n = headers.length;
  const total = 9020;
  const widths = headers.map(() => Math.floor(total / n));
  const border = { style: BorderStyle.SINGLE, size: 4, color: 'CCCCCC' };
  const cell = (text, w, header) => new TableCell({
    width: { size: w, type: WidthType.DXA },
    verticalAlign: VerticalAlign.CENTER,
    borders: { top: border, bottom: border, left: border, right: border },
    shading: header ? { type: ShadingType.CLEAR, fill: 'EEF1F4' } : undefined,
    children: [new Paragraph({ children: runs(text, { bold: header }), spacing: { before: 40, after: 40 } })],
  });
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ tableHeader: true, children: headers.map((h, i) => cell(h, widths[i], true)) }),
      ...dataRows.map((r) => new TableRow({ children: r.map((c, i) => cell((c ?? '').trim(), widths[i], false)) })),
    ],
  });
}

// ---------- 分块解析 ----------
const children = [];
let i = 0;
const isTableLine = (s) => s.trim().startsWith('|');
const splitRow = (s) => s.trim().replace(/^\|/, '').replace(/\|$/, '').split('|');

while (i < lines.length) {
  const line = lines[i];
  const t = line.trim();

  // 代码块
  if (t.startsWith('```')) {
    const buf = [];
    i++;
    while (i < lines.length && !lines[i].trim().startsWith('```')) { buf.push(lines[i]); i++; }
    i++;
    children.push(...CODE(buf));
    continue;
  }

  // 标题
  if (t.startsWith('### ')) { children.push(H3(t.slice(4))); i++; continue; }
  if (t.startsWith('## ')) { children.push(H2(t.slice(3))); i++; continue; }
  if (t.startsWith('# ')) { children.push(H1(t.slice(2))); i++; continue; }

  // 分隔线
  if (/^-{3,}$/.test(t)) { children.push(SPACER()); i++; continue; }

  // 表格
  if (isTableLine(t)) {
    const headerRow = splitRow(line);
    const rows = [];
    i++;
    // 跳过分隔行 |---|---|
    if (i < lines.length && /^\|?[\s:|-]+\|?$/.test(lines[i].trim())) i++;
    while (i < lines.length && isTableLine(lines[i])) { rows.push(splitRow(lines[i])); i++; }
    children.push(mkTable(headerRow, rows));
    continue;
  }

  // 引用
  if (t.startsWith('>')) {
    children.push(QUOTE(t.replace(/^>\s?/, '')));
    i++;
    continue;
  }

  // 列表
  if (/^[-*] /.test(t)) {
    children.push(B(t.replace(/^[-*]\s+/, '')));
    i++;
    continue;
  }
  if (/^\d+\. /.test(t)) {
    children.push(new Paragraph({ children: runs(t), bullet: { level: 0 }, spacing: { after: 60 } }));
    i++;
    continue;
  }

  // 空行
  if (t === '') { i++; continue; }

  // 普通段落
  children.push(P(t));
  i++;
}

const doc = new Document({
  creator: 'Claude',
  title: '产品需求文档(PRD)',
  styles: { default: { document: { run: { size: 22, font: 'Microsoft YaHei' } } } },
  sections: [{ properties: {}, children }],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(path.join(root, 'PRD.docx'), buf);
  console.log('OK_DOCX', buf.length, 'bytes');
});
