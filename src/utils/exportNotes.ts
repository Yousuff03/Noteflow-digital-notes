import { jsPDF } from 'jspdf';
import type { Note } from '../types/note';
import {
  formatAllNotesAsTxt,
  formatNoteAsTxt,
  formatNoteTimestamp,
  htmlToPlainText,
  toSafeFilename,
} from './notesLogic';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadNoteAsTxt(note: Note): void {
  const txt = formatNoteAsTxt(note);
  const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, toSafeFilename(note.title, 'txt'));
}

export function downloadAllNotesAsTxt(notes: Note[]): void {
  const txt = formatAllNotesAsTxt(notes);
  const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, 'noteflow-all-notes.txt');
}

interface PdfBlock {
  kind: 'h1' | 'h2' | 'h3' | 'bullet' | 'numbered' | 'checklist' | 'paragraph';
  text: string;
  checked?: boolean;
  index?: number;
}

function extractPdfBlocks(html: string): PdfBlock[] {
  if (!html.trim()) return [];

  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
    const root = doc.body.firstElementChild;
    if (root) {
      const blocks: PdfBlock[] = [];

      const walk = (node: Node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          const text = (node.textContent ?? '').replace(/\s+/g, ' ').trim();
          if (text) blocks.push({ kind: 'paragraph', text });
          return;
        }
        if (node.nodeType !== Node.ELEMENT_NODE) return;

        const el = node as HTMLElement;
        const tag = el.tagName.toLowerCase();

        if (el.classList.contains('checklist-item')) {
          const checked = el.getAttribute('data-checked') === 'true';
          const text = (el.querySelector('.checklist-text')?.textContent ?? el.textContent ?? '')
            .replace(/\s+/g, ' ')
            .trim();
          if (text) blocks.push({ kind: 'checklist', text, checked });
          return;
        }

        if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
          const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
          if (text) blocks.push({ kind: tag, text });
          return;
        }

        if (tag === 'ul') {
          el.querySelectorAll(':scope > li').forEach((li) => {
            const text = (li.textContent ?? '').replace(/\s+/g, ' ').trim();
            if (text) blocks.push({ kind: 'bullet', text });
          });
          return;
        }

        if (tag === 'ol') {
          el.querySelectorAll(':scope > li').forEach((li, idx) => {
            const text = (li.textContent ?? '').replace(/\s+/g, ' ').trim();
            if (text) blocks.push({ kind: 'numbered', text, index: idx + 1 });
          });
          return;
        }

        if (tag === 'p') {
          const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
          if (text) blocks.push({ kind: 'paragraph', text });
          return;
        }

        if (tag === 'div') {
          const hasBlockChildren = Array.from(el.children).some((child) => {
            const ct = child.tagName.toLowerCase();
            return (
              ct === 'div' ||
              ct === 'p' ||
              ct === 'ul' ||
              ct === 'ol' ||
              ct === 'h1' ||
              ct === 'h2' ||
              ct === 'h3'
            );
          });
          if (hasBlockChildren) {
            el.childNodes.forEach(walk);
          } else {
            const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
            if (text) blocks.push({ kind: 'paragraph', text });
          }
          return;
        }

        el.childNodes.forEach(walk);
      };

      root.childNodes.forEach(walk);
      if (blocks.length > 0) return blocks;
    }
  }

  return htmlToPlainText(html)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((text): PdfBlock => ({ kind: 'paragraph', text }));
}

function renderNoteIntoPdf(doc: jsPDF, note: Note, isFirstPage: boolean): void {
  if (!isFirstPage) {
    doc.addPage();
  }

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 18;
  const maxWidth = pageWidth - marginX * 2;
  let y = 20;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 18) {
      doc.addPage();
      y = 20;
    }
  };

  // Category & Tags Kicker
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(180, 131, 18);
  const tagLine =
    note.tags.length > 0 ? `  ·  ${note.tags.map((t) => `#${t}`).join('  ')}` : '';
  doc.text(`${note.category.toUpperCase()}${tagLine}`, marginX, y);
  y += 7;

  // Note Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(29, 29, 31);
  const titleLines = doc.splitTextToSize(note.title.trim() || 'Untitled Note', maxWidth);
  doc.text(titleLines, marginX, y);
  y += titleLines.length * 7.5 + 2;

  // Optional description
  if (note.description.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(134, 134, 139);
    const descLines = doc.splitTextToSize(note.description.trim(), maxWidth);
    doc.text(descLines, marginX, y);
    y += descLines.length * 5.2 + 3;
  }

  // Created & Last Updated Metadata
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(134, 134, 139);
  doc.text(
    `Created: ${formatNoteTimestamp(note.createdAt)}   |   Updated: ${formatNoteTimestamp(note.updatedAt)}`,
    marginX,
    y
  );
  y += 4;

  // Divider rule
  doc.setDrawColor(229, 229, 234);
  doc.setLineWidth(0.35);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 8;

  const blocks = extractPdfBlocks(note.content);
  if (blocks.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(10);
    doc.setTextColor(134, 134, 139);
    doc.text('(Empty note)', marginX, y);
    return;
  }

  for (const block of blocks) {
    if (block.kind === 'h1') {
      ensureSpace(11);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(29, 29, 31);
      const lines = doc.splitTextToSize(block.text, maxWidth);
      doc.text(lines, marginX, y);
      y += lines.length * 6.2 + 2.5;
      continue;
    }

    if (block.kind === 'h2') {
      ensureSpace(10);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(29, 29, 31);
      const lines = doc.splitTextToSize(block.text, maxWidth);
      doc.text(lines, marginX, y);
      y += lines.length * 5.6 + 2;
      continue;
    }

    if (block.kind === 'h3') {
      ensureSpace(9);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10.5);
      doc.setTextColor(29, 29, 31);
      const lines = doc.splitTextToSize(block.text, maxWidth);
      doc.text(lines, marginX, y);
      y += lines.length * 5.0 + 1.5;
      continue;
    }

    if (block.kind === 'checklist') {
      const prefix = block.checked ? '[x] ' : '[ ] ';
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(
        block.checked ? 134 : 29,
        block.checked ? 134 : 29,
        block.checked ? 139 : 31
      );
      const lines = doc.splitTextToSize(`${prefix}${block.text}`, maxWidth - 4);
      ensureSpace(lines.length * 5 + 2);
      doc.text(lines, marginX + 3, y);
      y += lines.length * 5 + 1.5;
      continue;
    }

    if (block.kind === 'bullet') {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(29, 29, 31);
      const lines = doc.splitTextToSize(`•  ${block.text}`, maxWidth - 4);
      ensureSpace(lines.length * 5 + 2);
      doc.text(lines, marginX + 3, y);
      y += lines.length * 5 + 1.5;
      continue;
    }

    if (block.kind === 'numbered') {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(29, 29, 31);
      const lines = doc.splitTextToSize(`${block.index ?? 1}. ${block.text}`, maxWidth - 4);
      ensureSpace(lines.length * 5 + 2);
      doc.text(lines, marginX + 3, y);
      y += lines.length * 5 + 1.5;
      continue;
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(29, 29, 31);
    const lines = doc.splitTextToSize(block.text, maxWidth);
    ensureSpace(lines.length * 5 + 2);
    doc.text(lines, marginX, y);
    y += lines.length * 5 + 2;
  }
}

function addPageFooters(doc: jsPDF): void {
  const totalPages = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(134, 134, 139);
    doc.text('NoteFlow Digital Notes', 18, pageHeight - 10);
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - 18, pageHeight - 10, {
      align: 'right',
    });
  }
}

export function downloadNoteAsPdf(note: Note): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  renderNoteIntoPdf(doc, note, true);
  addPageFooters(doc);
  doc.save(toSafeFilename(note.title, 'pdf'));
}

export function downloadAllNotesAsPdf(notes: Note[]): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  if (notes.length === 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('No notes available to export.', 18, 24);
  } else {
    notes.forEach((note, index) => {
      renderNoteIntoPdf(doc, note, index === 0);
    });
  }
  addPageFooters(doc);
  doc.save('noteflow-all-notes.pdf');
}
