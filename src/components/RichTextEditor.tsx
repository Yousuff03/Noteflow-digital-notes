import { useEffect, useRef, useState } from 'react';
import {
  Bold,
  CheckSquare,
  Heading1,
  Heading2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Pilcrow,
  Underline,
} from 'lucide-react';
import { normalizeUrl, sanitizeHtml } from '../utils/notesLogic';

interface RichTextEditorProps {
  noteId: string;
  content: string;
  readOnly?: boolean;
  showToolbar?: boolean;
  onChange: (sanitizedHtml: string) => void;
}

interface ActiveFormats {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  unorderedList: boolean;
  orderedList: boolean;
  heading1: boolean;
  heading2: boolean;
}

export function RichTextEditor({
  noteId,
  content,
  readOnly = false,
  showToolbar = true,
  onChange,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const lastEmittedHtmlRef = useRef<string>('');
  const lastNoteIdRef = useRef<string>('');
  const [linkPopoverOpen, setLinkPopoverOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');
  const [linkError, setLinkError] = useState('');
  const [formats, setFormats] = useState<ActiveFormats>({
    bold: false,
    italic: false,
    underline: false,
    unorderedList: false,
    orderedList: false,
    heading1: false,
    heading2: false,
  });

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const sanitized = sanitizeHtml(content);
    const noteChanged = lastNoteIdRef.current !== noteId;
    const externallyUpdated = sanitized !== lastEmittedHtmlRef.current;

    if (noteChanged || externallyUpdated) {
      el.innerHTML = sanitized;
      lastNoteIdRef.current = noteId;
      lastEmittedHtmlRef.current = sanitized;
      const items = el.querySelectorAll<HTMLElement>('.checklist-item');
      items.forEach((item) => {
        const cb = item.querySelector<HTMLInputElement>('input[type="checkbox"]');
        if (cb) {
          cb.checked = item.getAttribute('data-checked') === 'true';
        }
      });
    }
  }, [noteId, content]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    const items = el.querySelectorAll<HTMLElement>('.checklist-item');
    items.forEach((item) => {
      const cb = item.querySelector<HTMLInputElement>('input[type="checkbox"]');
      if (cb) {
        const checked = cb.checked;
        item.setAttribute('data-checked', checked ? 'true' : 'false');
        if (checked) {
          cb.setAttribute('checked', 'checked');
        } else {
          cb.removeAttribute('checked');
        }
      }
    });
    const sanitized = sanitizeHtml(el.innerHTML);
    lastEmittedHtmlRef.current = sanitized;
    onChange(sanitized);
  };

  const refreshFormats = () => {
    try {
      const block = (document.queryCommandValue('formatBlock') || '').toLowerCase();
      setFormats({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        unorderedList: document.queryCommandState('insertUnorderedList'),
        orderedList: document.queryCommandState('insertOrderedList'),
        heading1: block === 'h1',
        heading2: block === 'h2',
      });
    } catch {
      // Ignore queryCommandState errors in restricted contexts
    }
  };

  const execFormat = (command: string, value?: string) => {
    if (readOnly) return;
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    emitChange();
    refreshFormats();
  };

  const handleInsertChecklist = () => {
    if (readOnly || !editorRef.current) return;
    editorRef.current.focus();

    const itemDiv = document.createElement('div');
    itemDiv.className = 'checklist-item';
    itemDiv.setAttribute('data-checked', 'false');

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.setAttribute('aria-label', 'Checklist item');

    const textSpan = document.createElement('span');
    textSpan.className = 'checklist-text';
    textSpan.textContent = 'To-do item';

    itemDiv.appendChild(checkbox);
    itemDiv.appendChild(textSpan);

    const selection = window.getSelection();
    if (
      selection &&
      selection.rangeCount > 0 &&
      editorRef.current.contains(selection.anchorNode)
    ) {
      const range = selection.getRangeAt(0);
      range.collapse(false);
      range.insertNode(itemDiv);
    } else {
      editorRef.current.appendChild(itemDiv);
    }

    const range = document.createRange();
    range.selectNodeContents(textSpan);
    const sel = window.getSelection();
    if (sel) {
      sel.removeAllRanges();
      sel.addRange(range);
    }

    emitChange();
  };

  const openLinkPopover = () => {
    if (readOnly) return;
    const selection = window.getSelection();
    if (
      selection &&
      selection.rangeCount > 0 &&
      editorRef.current?.contains(selection.anchorNode)
    ) {
      savedRangeRef.current = selection.getRangeAt(0).cloneRange();
      setLinkText(selection.toString());
    } else {
      savedRangeRef.current = null;
      setLinkText('');
    }
    setLinkUrl('');
    setLinkError('');
    setLinkPopoverOpen(true);
  };

  const handleInsertLink = (e: React.FormEvent) => {
    e.preventDefault();
    const safeUrl = normalizeUrl(linkUrl);
    if (!safeUrl) {
      setLinkError('Please enter a valid web or email address.');
      return;
    }

    if (!editorRef.current) return;
    editorRef.current.focus();

    const selection = window.getSelection();
    if (savedRangeRef.current && selection) {
      selection.removeAllRanges();
      selection.addRange(savedRangeRef.current);
    }

    const anchor = document.createElement('a');
    anchor.href = safeUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.textContent = linkText.trim() || safeUrl;

    if (
      selection &&
      selection.rangeCount > 0 &&
      editorRef.current.contains(selection.anchorNode)
    ) {
      const range = selection.getRangeAt(0);
      range.deleteContents();
      range.insertNode(anchor);
      range.setStartAfter(anchor);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
    } else {
      editorRef.current.appendChild(anchor);
    }

    setLinkPopoverOpen(false);
    setLinkUrl('');
    setLinkText('');
    setLinkError('');
    emitChange();
  };

  const handleEditorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'INPUT' && (target as HTMLInputElement).type === 'checkbox') {
      if (readOnly) {
        e.preventDefault();
        return;
      }
      const item = target.closest('.checklist-item');
      if (item) {
        const checked = (target as HTMLInputElement).checked;
        item.setAttribute('data-checked', checked ? 'true' : 'false');
        emitChange();
      }
    }
    refreshFormats();
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (readOnly) return;

    if (e.key === 'Enter' && !e.shiftKey) {
      const selection = window.getSelection();
      const anchorNode = selection?.anchorNode;
      const parentEl =
        anchorNode?.nodeType === Node.ELEMENT_NODE
          ? (anchorNode as HTMLElement)
          : anchorNode?.parentElement;
      const checklistItem = parentEl?.closest('.checklist-item');
      if (checklistItem && editorRef.current?.contains(checklistItem)) {
        e.preventDefault();
        const newItem = document.createElement('div');
        newItem.className = 'checklist-item';
        newItem.setAttribute('data-checked', 'false');

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.setAttribute('aria-label', 'Checklist item');

        const span = document.createElement('span');
        span.className = 'checklist-text';
        span.innerHTML = '<br>';

        newItem.appendChild(cb);
        newItem.appendChild(span);
        checklistItem.insertAdjacentElement('afterend', newItem);

        const range = document.createRange();
        range.setStart(span, 0);
        range.collapse(true);
        selection?.removeAllRanges();
        selection?.addRange(range);
        emitChange();
      }
    }
  };

  const toolBtnClass = (active: boolean) =>
    `flex h-7 w-7 shrink-0 items-center justify-center rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B949] ${
      active
        ? 'bg-[#E8E8ED] dark:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7]'
        : 'text-[#86868B] dark:text-[#98989D] hover:bg-[#F5F5F7] dark:hover:bg-[#2C2C2E] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
    }`;

  return (
    <div className="flex flex-col flex-1">
      {!readOnly && showToolbar && (
        <div
          role="toolbar"
          aria-label="Text formatting toolbar"
          className="mb-4 flex items-center gap-0.5 overflow-x-auto border-y border-[#E5E5EA] dark:border-[#3A3A3C] py-1.5"
        >
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormat('bold')}
            aria-label="Bold"
            aria-pressed={formats.bold}
            title="Bold (Cmd/Ctrl+B)"
            className={toolBtnClass(formats.bold)}
          >
            <Bold className="h-[15px] w-[15px]" strokeWidth={1.85} />
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormat('italic')}
            aria-label="Italic"
            aria-pressed={formats.italic}
            title="Italic (Cmd/Ctrl+I)"
            className={toolBtnClass(formats.italic)}
          >
            <Italic className="h-[15px] w-[15px]" strokeWidth={1.85} />
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormat('underline')}
            aria-label="Underline"
            aria-pressed={formats.underline}
            title="Underline (Cmd/Ctrl+U)"
            className={toolBtnClass(formats.underline)}
          >
            <Underline className="h-[15px] w-[15px]" strokeWidth={1.85} />
          </button>

          <span aria-hidden="true" className="mx-1 h-3.5 w-px bg-[#E5E5EA] dark:bg-[#3A3A3C]" />

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormat('formatBlock', '<h1>')}
            aria-label="Heading 1"
            aria-pressed={formats.heading1}
            title="Heading 1"
            className={toolBtnClass(formats.heading1)}
          >
            <Heading1 className="h-[15px] w-[15px]" strokeWidth={1.85} />
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormat('formatBlock', '<h2>')}
            aria-label="Heading 2"
            aria-pressed={formats.heading2}
            title="Heading 2"
            className={toolBtnClass(formats.heading2)}
          >
            <Heading2 className="h-[15px] w-[15px]" strokeWidth={1.85} />
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormat('formatBlock', '<p>')}
            aria-label="Paragraph text"
            title="Body text"
            className={toolBtnClass(!formats.heading1 && !formats.heading2)}
          >
            <Pilcrow className="h-[15px] w-[15px]" strokeWidth={1.85} />
          </button>

          <span aria-hidden="true" className="mx-1 h-3.5 w-px bg-[#E5E5EA] dark:bg-[#3A3A3C]" />

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormat('insertUnorderedList')}
            aria-label="Bullet list"
            aria-pressed={formats.unorderedList}
            title="Bullet list"
            className={toolBtnClass(formats.unorderedList)}
          >
            <List className="h-[15px] w-[15px]" strokeWidth={1.85} />
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormat('insertOrderedList')}
            aria-label="Numbered list"
            aria-pressed={formats.orderedList}
            title="Numbered list"
            className={toolBtnClass(formats.orderedList)}
          >
            <ListOrdered className="h-[15px] w-[15px]" strokeWidth={1.85} />
          </button>

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleInsertChecklist}
            aria-label="Insert checklist item"
            title="Checklist"
            className={toolBtnClass(false)}
          >
            <CheckSquare className="h-[15px] w-[15px]" strokeWidth={1.85} />
          </button>

          <span aria-hidden="true" className="mx-1 h-3.5 w-px bg-[#E5E5EA] dark:bg-[#3A3A3C]" />

          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={openLinkPopover}
            aria-label="Insert link"
            aria-expanded={linkPopoverOpen}
            title="Insert link"
            className={toolBtnClass(linkPopoverOpen)}
          >
            <Link2 className="h-[15px] w-[15px]" strokeWidth={1.85} />
          </button>
        </div>
      )}

      {linkPopoverOpen && !readOnly && (
        <form
          onSubmit={handleInsertLink}
          className="mb-4 flex flex-col sm:flex-row sm:items-end gap-2.5 rounded-lg border border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#F5F5F7] dark:bg-[#2C2C2E] px-3.5 py-2.5"
        >
          <div className="flex-1 min-w-0">
            <label
              htmlFor="editor-link-url"
              className="block text-[11.5px] font-medium text-[#86868B] dark:text-[#98989D] mb-1"
            >
              URL
            </label>
            <input
              id="editor-link-url"
              type="text"
              value={linkUrl}
              onChange={(e) => {
                setLinkUrl(e.target.value);
                setLinkError('');
              }}
              placeholder="https://example.com"
              className="w-full rounded-md border border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#FFFFFF] dark:bg-[#1C1C1E] px-2.5 py-1.5 text-[12.5px] text-[#1D1D1F] dark:text-[#F5F5F7] focus:border-[#E9B949] focus:outline-none"
              autoFocus
            />
          </div>

          <div className="flex-1 min-w-0">
            <label
              htmlFor="editor-link-label"
              className="block text-[11.5px] font-medium text-[#86868B] dark:text-[#98989D] mb-1"
            >
              Label (optional)
            </label>
            <input
              id="editor-link-label"
              type="text"
              value={linkText}
              onChange={(e) => setLinkText(e.target.value)}
              placeholder="Reference link"
              className="w-full rounded-md border border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#FFFFFF] dark:bg-[#1C1C1E] px-2.5 py-1.5 text-[12.5px] text-[#1D1D1F] dark:text-[#F5F5F7] focus:border-[#E9B949] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="submit"
              className="rounded-md bg-[#1D1D1F] dark:bg-[#F5F5F7] px-3 py-1.5 text-[12px] font-medium text-[#FFFFFF] dark:text-[#1D1D1F] hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              Add Link
            </button>
            <button
              type="button"
              onClick={() => setLinkPopoverOpen(false)}
              className="rounded-md border border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#FFFFFF] dark:bg-[#1C1C1E] px-2.5 py-1.5 text-[12px] text-[#86868B] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
          </div>

          {linkError && (
            <p className="w-full text-[12px] text-[#C41A16] dark:text-[#FF6961]">{linkError}</p>
          )}
        </form>
      )}

      <div
        ref={editorRef}
        contentEditable={!readOnly}
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="Note content editor"
        data-placeholder="Start writing..."
        onInput={emitChange}
        onClick={handleEditorClick}
        onKeyUp={refreshFormats}
        onKeyDown={handleEditorKeyDown}
        className="note-editor-content min-h-[420px] flex-1 py-1 text-[#1D1D1F] dark:text-[#F5F5F7]"
      />
    </div>
  );
}
