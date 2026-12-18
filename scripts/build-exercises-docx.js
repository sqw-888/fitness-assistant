/**
 * 生成「动作库清单」Word 文档:从 API 拉取动作库,按分类整理成 docx。
 *   node scripts/build-exercises-docx.js
 */
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel,
  Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType, VerticalAlign,
} = require('docx');

const MUSCLE = { full_body: '全身', cardio: '心肺', legs: '下肢', glutes: '臀肌', chest: '胸部', back: '背部', shoulders: '肩部', arms: '手臂', core: '核心', mobility: '柔韧', recovery: '恢复' };
const CATEGORY = { strength: '力量', cardio: '有氧', core: '核心', mobility: '柔韧', recovery: '恢复' };
const CATEGORY_ORDER = ['strength', 'cardio', 'core', 'mobility', 'recovery'];
const EQUIPMENT = { none: '徒手', band: '弹力带', dumbbell: '哑铃', gym: '健身房器械' };
const PHASE = { menstrual: '月经期', follicular: '卵泡期', ovulation: '排卵期', luteal: '黄体期' };
const DIFF = { 1: '入门', 2: '中等', 3: '进阶' };
const INTENSITY = { 1: '恢复', 2: '轻松', 3: '中等', 4: '进阶', 5: '高强度' };

const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun({ text: t })], spacing: { before: 360, after: 160 } });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun({ text: t })], spacing: { before: 280, after: 120 } });
const P = (t, o = {}) => new Paragraph({ children: [new TextRun({ text: t, ...o })], spacing: { after: 100 } });
const NAME = (t) => new Paragraph({ children: [new TextRun({ text: t, bold: true, size: 24 })], spacing: { before: 160, after: 40 } });
const META = (t) => new Paragraph({ children: [new TextRun({ text: t, color: '666666', size: 19 })], spacing: { after: 60 } });
const BODY = (t) => new Paragraph({ children: [new TextRun({ text: t })], spacing: { after: 80 } });

function mkTable(headers, rows) {
  const total = 9020;
  const widths = headers.map(() => Math.floor(total / headers.length));
  const border = { style: BorderStyle.SINGLE, size: 4, color: 'CCCCCC' };
  const cell = (text, w, header) => new TableCell({
    width: { size: w, type: WidthType.DXA },
    verticalAlign: VerticalAlign.CENTER,
    borders: { top: border, bottom: border, left: border, right: border },
    shading: header ? { type: ShadingType.CLEAR, fill: 'EEF1F4' } : undefined,
    children: [new Paragraph({ children: [new TextRun({ text, bold: header })], spacing: { before: 40, after: 40 } })],
  });
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({ tableHeader: true, children: headers.map((h, i) => cell(h, widths[i], true)) }),
      ...rows.map((r) => new TableRow({ children: r.map((c, i) => cell(c, widths[i], false)) })),
    ],
  });
}

async function main() {
  const res = await fetch('http://localhost:3001/api/exercises');
  const data = await res.json();
  const items = data.items;

  const children = [];
  children.push(H1('知身 · 动作库清单'));
  children.push(P(`共 ${items.length} 个动作,更新于 ${new Date().toISOString().slice(0, 10)}。`, { color: '666666' }));

  // 概览表
  const counts = {};
  for (const e of items) counts[e.category] = (counts[e.category] || 0) + 1;
  children.push(H2('分类概览'));
  children.push(mkTable(
    ['分类', '数量', '说明'],
    CATEGORY_ORDER.map((c) => [CATEGORY[c], String(counts[c] || 0), categoryDesc(c)]),
  ));

  // 分节
  for (const cat of CATEGORY_ORDER) {
    const list = items.filter((e) => e.category === cat);
    if (list.length === 0) continue;
    children.push(H2(`${CATEGORY[cat]}(${list.length})`));
    for (const e of list) {
      const phases = (e.phaseSuitability || []).map((p) => PHASE[p] || p).join(' / ');
      children.push(NAME(e.name));
      children.push(META(`${EQUIPMENT[e.equipment] || e.equipment} · ${MUSCLE[e.muscleGroup] || e.muscleGroup} · 难度${DIFF[e.difficulty] || e.difficulty} · 强度${INTENSITY[e.intensity] || e.intensity} · 适合${phases}`));
      children.push(BODY(`动作要领:${e.instructions}`));
      if (e.cautions) children.push(BODY(`注意事项:${e.cautions}`));
    }
  }

  const doc = new Document({
    creator: 'Claude',
    title: '知身 · 动作库清单',
    styles: { default: { document: { run: { size: 21, font: 'Microsoft YaHei' } } } },
    sections: [{ properties: {}, children }],
  });

  const out = path.join(__dirname, '..', '动作库清单.docx');
  const buf = await Packer.toBuffer(doc);
  fs.writeFileSync(out, buf);
  console.log('OK_DOCX', out, buf.length, 'bytes');
}

function categoryDesc(c) {
  return { strength: '负重/自重训练', cardio: '心肺燃脂', core: '核心稳定', mobility: '柔韧与活动度', recovery: '舒缓恢复' }[c] || '';
}

main().catch((e) => { console.error(e); process.exit(1); });
