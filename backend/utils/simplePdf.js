// Zero-dependency pure-JS A4 Landscape PDF 1.4 generator.
// Uses standard Type1 Helvetica / Helvetica-Bold (WinAnsi) with byte-accurate xref.
// Designed for low-RAM tabular operational reports (Insurance & Daily Leads PDFs).

const PAGE_W = 842;
const PAGE_H = 595;
const MARGIN = 32;

const ASCII_MAP = new Map([
  ['₹', 'Rs. '],
  ['–', '-'],
  ['—', '-'],
  ['•', '-'],
  ['·', '|'],
  ['“', '"'],
  ['”', '"'],
  ['‘', "'"],
  ['’', "'"],
  ['…', '...'],
  ['\u00a0', ' '],
]);

export function sanitizePdfText(value, fallback = '-') {
  if (value === null || value === undefined) return fallback;
  let out = '';
  for (const ch of String(value)) {
    if (ASCII_MAP.has(ch)) {
      out += ASCII_MAP.get(ch);
    } else {
      const code = ch.charCodeAt(0);
      if (code >= 0x20 && code <= 0x7e) out += ch;
      else if (code === 0x09 || code === 0x0a || code === 0x0d) out += ' ';
    }
  }
  const cleaned = out.replace(/\s+/g, ' ').trim();
  return cleaned || fallback;
}

function escapePdfString(str) {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function estimateTextWidth(text, size, bold = false) {
  const factor = bold ? 0.57 : 0.52;
  let units = 0;
  for (const ch of text) {
    if ('ilIj.,:;|! '.includes(ch)) units += 0.3;
    else if ('mwMWQG@%'.includes(ch)) units += 0.85;
    else if (ch >= 'A' && ch <= 'Z') units += 0.68;
    else units += factor;
  }
  return units * size;
}

function fitText(value, maxWidthPt, size, bold = false) {
  let str = sanitizePdfText(value, '-');
  if (estimateTextWidth(str, size, bold) <= maxWidthPt) return str;
  while (str.length > 3 && estimateTextWidth(`${str}...`, size, bold) > maxWidthPt) {
    str = str.slice(0, -1);
  }
  return `${str.trimEnd()}...`;
}

function rgbOp(color, stroke = false) {
  const [r, g, b] = color;
  return `${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} ${stroke ? 'RG' : 'rg'}`;
}

export function buildTabularReportPdf({
  title = 'HARIRAM MOTORS',
  subtitle = '',
  summaryLine = '',
  columns = [],
  sections = [],
  footerText = '',
  accentColor = [0.30, 0.14, 0.56],
}) {
  const contentWidth = PAGE_W - MARGIN * 2;
  const pages = [];
  let cmds = [];
  let y = PAGE_H - MARGIN;

  const pushPage = () => {
    pages.push(cmds.join('\n'));
    cmds = [];
    y = PAGE_H - MARGIN;
  };

  const drawRect = (x, rectY, w, h, fillColor) => {
    cmds.push(`${rgbOp(fillColor)} ${x.toFixed(2)} ${rectY.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  };

  const drawLine = (x1, y1, x2, y2, strokeColor, lineWidth = 0.5) => {
    cmds.push(
      `${lineWidth.toFixed(2)} w ${rgbOp(strokeColor, true)} ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`
    );
  };

  const drawText = (rawText, x, textY, size, { bold = false, color = [0.12, 0.14, 0.18] } = {}) => {
    const safe = escapePdfString(sanitizePdfText(rawText, ''));
    if (!safe) return;
    cmds.push(
      `BT /${bold ? 'F2' : 'F1'} ${size.toFixed(1)} Tf ${rgbOp(color)} 1 0 0 1 ${x.toFixed(2)} ${textY.toFixed(2)} Tm (${safe}) Tj ET`
    );
  };

  const drawHeaderBar = (isContinuation = false) => {
    if (!isContinuation) {
      const barH = 44;
      drawRect(MARGIN, y - barH, contentWidth, barH, accentColor);
      drawText(title, MARGIN + 12, y - 19, 16, { bold: true, color: [1, 1, 1] });
      if (subtitle) {
        drawText(fitText(subtitle, contentWidth - 24, 9.5), MARGIN + 12, y - 34, 9.5, {
          color: [0.91, 0.88, 0.98],
        });
      }
      y -= barH + 8;
      if (summaryLine) {
        const sumH = 21;
        drawRect(MARGIN, y - sumH, contentWidth, sumH, [0.95, 0.94, 0.98]);
        drawText(fitText(summaryLine, contentWidth - 18, 9.2, true), MARGIN + 9, y - 14, 9.2, {
          bold: true,
          color: [0.22, 0.16, 0.38],
        });
        y -= sumH + 10;
      }
    } else {
      const barH = 24;
      drawRect(MARGIN, y - barH, contentWidth, barH, accentColor);
      drawText(`${title} (continued)`, MARGIN + 10, y - 16, 10.5, { bold: true, color: [1, 1, 1] });
      y -= barH + 10;
    }
  };

  const drawTableHeader = () => {
    const rowH = 18;
    drawRect(MARGIN, y - rowH, contentWidth, rowH, [0.92, 0.91, 0.97]);
    let x = MARGIN;
    for (const col of columns) {
      drawText(fitText(col.label, col.width - 6, 8.2, true), x + 4, y - 12, 8.2, {
        bold: true,
        color: [0.18, 0.16, 0.28],
      });
      x += col.width;
    }
    drawLine(MARGIN, y - rowH, MARGIN + contentWidth, y - rowH, [0.76, 0.74, 0.85], 0.6);
    y -= rowH;
  };

  drawHeaderBar(false);

  for (const section of sections) {
    const rows = Array.isArray(section.rows) ? section.rows : [];
    const barColor = section.color || accentColor;

    if (y < 108) {
      pushPage();
      drawHeaderBar(true);
    }

    const secH = 22;
    drawRect(MARGIN, y - secH, contentWidth, secH, barColor);
    drawText(
      fitText(`${section.title} (${rows.length})`, contentWidth - 16, 10.2, true),
      MARGIN + 8,
      y - 14.5,
      10.2,
      { bold: true, color: [1, 1, 1] }
    );
    y -= secH + 2;
    drawTableHeader();

    if (!rows.length) {
      drawText('No records in this section.', MARGIN + 6, y - 12, 8.5, { color: [0.45, 0.48, 0.54] });
      y -= 20;
    } else {
      rows.forEach((rowCells, idx) => {
        const rowH = 16;
        if (y - rowH < 44) {
          pushPage();
          drawHeaderBar(true);
          drawTableHeader();
        }
        if (idx % 2 === 1) {
          drawRect(MARGIN, y - rowH, contentWidth, rowH, [0.975, 0.975, 0.99]);
        }
        let x = MARGIN;
        columns.forEach((col, cIdx) => {
          const val = rowCells[cIdx] ?? '-';
          drawText(fitText(val, col.width - 7, 8, !!col.bold), x + 4, y - 11, 8, {
            bold: !!col.bold,
            color: [0.16, 0.18, 0.23],
          });
          x += col.width;
        });
        drawLine(MARGIN, y - rowH, MARGIN + contentWidth, y - rowH, [0.90, 0.91, 0.94], 0.35);
        y -= rowH;
      });
    }
    y -= 12;
  }

  if (cmds.length > 0) pushPage();

  // Stamp footers & page numbers cleanly
  const totalPages = pages.length;
  const finalizedPages = pages.map((pageCmds, idx) => {
    const fLine = `${0.5} w ${rgbOp([0.82, 0.84, 0.88], true)} ${MARGIN} 34 m ${PAGE_W - MARGIN} 34 l S`;
    const leftText = footerText
      ? `BT /F1 7.5 Tf ${rgbOp([0.42, 0.45, 0.50])} 1 0 0 1 ${MARGIN} 22 Tm (${escapePdfString(
          fitText(footerText, contentWidth - 90, 7.5)
        )}) Tj ET`
      : '';
    const pageLabel = `Page ${idx + 1} of ${totalPages}`;
    const rightX = PAGE_W - MARGIN - estimateTextWidth(pageLabel, 7.5) - 2;
    const rightText = `BT /F1 7.5 Tf ${rgbOp([0.42, 0.45, 0.50])} 1 0 0 1 ${rightX.toFixed(2)} 22 Tm (${pageLabel}) Tj ET`;
    return `${pageCmds}\n${fLine}\n${leftText}\n${rightText}`;
  });

  // Assemble PDF 1.4 objects
  const objects = new Map();
  objects.set(1, '<< /Type /Catalog /Pages 2 0 R >>');
  objects.set(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  objects.set(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

  const pageIds = [];
  let nextId = 5;
  for (const streamBody of finalizedPages) {
    const contentId = nextId++;
    const pageId = nextId++;
    const streamLen = Buffer.byteLength(streamBody, 'latin1');
    objects.set(contentId, `<< /Length ${streamLen} >>\nstream\n${streamBody}\nendstream`);
    objects.set(
      pageId,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }
  objects.set(2, `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`);

  const chunks = [];
  const header = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  chunks.push(Buffer.from(header, 'latin1'));
  let offset = chunks[0].length;
  const xref = new Array(nextId).fill('0000000000 65535 f \n');

  for (let id = 1; id < nextId; id++) {
    const body = `${id} 0 obj\n${objects.get(id)}\nendobj\n`;
    const buf = Buffer.from(body, 'latin1');
    xref[id] = `${String(offset).padStart(10, '0')} 00000 n \n`;
    chunks.push(buf);
    offset += buf.length;
  }

  const xrefStart = offset;
  let trailer = `xref\n0 ${nextId}\n`;
  for (let id = 0; id < nextId; id++) trailer += xref[id];
  trailer += `trailer\n<< /Size ${nextId} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  chunks.push(Buffer.from(trailer, 'latin1'));

  return Buffer.concat(chunks);
}
