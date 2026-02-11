import type { MergedQuestion } from './mergeQuestions';

let fontCache: ArrayBuffer | null = null;

async function loadFont(): Promise<ArrayBuffer> {
  if (fontCache) return fontCache;
  const res = await fetch(
    'https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/notosansjp/NotoSansJP%5Bwght%5D.ttf'
  );
  if (!res.ok) throw new Error('フォントの読み込みに失敗しました');
  fontCache = await res.arrayBuffer();
  return fontCache;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function exportMergedPdf(merged: MergedQuestion[]): Promise<void> {
  const [{ jsPDF }, fontData] = await Promise.all([
    import('jspdf'),
    loadFont(),
  ]);

  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  // Register font
  const fontBase64 = arrayBufferToBase64(fontData);
  doc.addFileToVFS('NotoSansJP.ttf', fontBase64);
  doc.addFont('NotoSansJP.ttf', 'NotoSansJP', 'normal');
  doc.setFont('NotoSansJP');

  const pageWidth = 210;
  const marginLeft = 15;
  const marginRight = 15;
  const marginTop = 20;
  const marginBottom = 20;
  const contentWidth = pageWidth - marginLeft - marginRight;
  const pageHeight = 297;
  let y = marginTop;

  function checkNewPage(needed: number) {
    if (y + needed > pageHeight - marginBottom) {
      doc.addPage();
      y = marginTop;
    }
  }

  function wrapText(text: string, fontSize: number, maxWidth: number): string[] {
    doc.setFontSize(fontSize);
    return doc.splitTextToSize(text, maxWidth) as string[];
  }

  // Title
  doc.setFontSize(16);
  doc.text('テスト再現問題 統合結果', marginLeft, y);
  y += 10;

  doc.setFontSize(8);
  doc.setTextColor(128, 128, 128);
  doc.text(`生成日: ${new Date().toLocaleDateString('ja-JP')}  問題数: ${merged.length}問`, marginLeft, y);
  doc.setTextColor(0, 0, 0);
  y += 8;

  for (const q of merged) {
    // Estimate height needed for this question
    const questionLines = wrapText(`問${q.number}. ${q.merged.text}`, 11, contentWidth - 5);
    let estimatedHeight = questionLines.length * 5 + 4;
    for (const c of q.merged.choices) {
      if (c.variants.length > 0) estimatedHeight += 5;
    }
    estimatedHeight += 8; // extra for contributors and spacing

    checkNewPage(Math.min(estimatedHeight, 60));

    // Question number + text
    doc.setFontSize(11);
    doc.setFont('NotoSansJP', 'normal');
    for (let i = 0; i < questionLines.length; i++) {
      doc.text(questionLines[i], marginLeft, y);
      y += 5;
    }
    y += 1;

    // Choices
    doc.setFontSize(10);
    for (const c of q.merged.choices) {
      if (c.variants.length === 0) continue;
      checkNewPage(6);

      const choiceText = c.variants.length === 1
        ? `  ${c.label}. ${c.variants[0]}`
        : `  ${c.label}. ${c.variants[0]}【別: ${c.variants.slice(1).join(' / ')}】`;

      const choiceLines = wrapText(choiceText, 10, contentWidth - 10);
      for (const line of choiceLines) {
        doc.text(line, marginLeft + 3, y);
        y += 4.5;
      }

      // Label conflicts
      if (c.labelConflicts && c.labelConflicts.length > 0) {
        doc.setFontSize(8);
        doc.setTextColor(200, 80, 0);
        for (const lc of c.labelConflicts) {
          checkNewPage(4);
          const lcLines = wrapText(`※${lc}`, 8, contentWidth - 15);
          for (const line of lcLines) {
            doc.text(line, marginLeft + 8, y);
            y += 3.5;
          }
        }
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(10);
      }
    }

    // Notes about label shifts
    if (q.merged.notes.length > 0) {
      doc.setFontSize(8);
      doc.setTextColor(200, 80, 0);
      for (const note of q.merged.notes) {
        checkNewPage(4);
        const noteLines = wrapText(note, 8, contentWidth - 5);
        for (const line of noteLines) {
          doc.text(line, marginLeft + 3, y);
          y += 3.5;
        }
      }
      doc.setTextColor(0, 0, 0);
    }

    // Contributors
    if (q.contributors.length > 0) {
      doc.setFontSize(8);
      doc.setTextColor(128, 128, 128);
      checkNewPage(4);
      doc.text(`[記録: ${q.contributors.join(', ')}]`, marginLeft + 3, y);
      doc.setTextColor(0, 0, 0);
      y += 5;
    }

    y += 4; // spacing between questions
  }

  doc.save(`exam-merged-${Date.now()}.pdf`);
}
