import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Copy,
  FileText,
  HelpCircle,
  Lightbulb,
  ListChecks,
  Loader2,
  Plus,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import type { AiAssistAction } from '../types/note';
import { requestAiAssist } from '../utils/apiClient';

interface AiAssistantPanelProps {
  noteTitle: string;
  noteContent: string;
  onInsertContent: (textChunk: string) => void;
  onApplyTitle: (suggestedTitle: string) => void;
  onClose: () => void;
}

const AI_ACTIONS: Array<{
  id: AiAssistAction;
  label: string;
  icon: typeof Sparkles;
}> = [
  { id: 'summarize', label: 'Summarize', icon: FileText },
  { id: 'key_points', label: 'Key Points', icon: ListChecks },
  { id: 'revision', label: 'Revision Notes', icon: BookOpen },
  { id: 'bullets', label: 'Bullet Points', icon: ListChecks },
  { id: 'suggest_title', label: 'Suggest Title', icon: Type },
  { id: 'explain_simple', label: 'Explain Simply', icon: Lightbulb },
  { id: 'qa', label: 'Generate Questions', icon: HelpCircle },
];

export function AiAssistantPanel({
  noteTitle,
  noteContent,
  onInsertContent,
  onApplyTitle,
  onClose,
}: AiAssistantPanelProps) {
  const [activeAction, setActiveAction] = useState<AiAssistAction | null>(null);
  const [customPrompt, setCustomPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const responseCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (result && !loading) {
      responseCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [result, loading]);

  const handleRunAction = async (action: AiAssistAction) => {
    setError('');
    setCopied(false);
    setActiveAction(action);

    if (!noteContent.trim() && !noteTitle.trim()) {
      setError('Add a title or some content to your note first.');
      return;
    }

    setLoading(true);
    try {
      const output = await requestAiAssist({
        action,
        title: noteTitle,
        content: noteContent,
        customPrompt: customPrompt.trim() || undefined,
      });
      setResult(output);
    } catch (err) {
      setResult('');
      setError(
        err instanceof Error
          ? err.message
          : 'AI assistant is currently unavailable. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Unable to copy to clipboard in this browser.');
    }
  };

  const handleInsert = () => {
    if (!result) return;
    if (activeAction === 'suggest_title') {
      onApplyTitle(result.replace(/^#+\s*/, '').replace(/^["']|["']$/g, '').trim());
    } else {
      onInsertContent(result);
    }
  };

  return (
    <aside
      aria-label="AI Assistant"
      className="flex flex-col border-t xl:border-t-0 xl:border-l border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#F5F5F7] dark:bg-[#2C2C2E] xl:w-[300px] shrink-0 overflow-hidden"
    >
      {/* Inspector Header */}
      <div className="flex h-12 items-center justify-between border-b border-[#E5E5EA] dark:border-[#3A3A3C] px-4 shrink-0">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-[#E9B949]" strokeWidth={1.85} />
          <h2 className="text-[13px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            AI Assistant
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close AI Assistant"
          className="flex h-6 w-6 items-center justify-center rounded-md text-[#86868B] dark:text-[#98989D] hover:bg-[#E8E8ED] dark:hover:bg-[#3A3A3C] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Inspector Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
        <div>
          <label
            htmlFor="ai-focus-input"
            className="block text-[11.5px] font-medium text-[#86868B] dark:text-[#98989D] mb-1"
          >
            Focus (optional)
          </label>
          <input
            id="ai-focus-input"
            type="text"
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="Specific topic or audience…"
            className="w-full rounded-lg border border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#FFFFFF] dark:bg-[#1C1C1E] px-2.5 py-1.5 text-[12.5px] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#86868B] dark:placeholder:text-[#98989D] focus:border-[#E9B949] focus:outline-none"
          />
        </div>

        {/* Clean Monochrome Action List */}
        <div className="grid grid-cols-2 gap-1.5">
          {AI_ACTIONS.map(({ id, label, icon: Icon }, index) => {
            const isSelected = activeAction === id;
            const isLastOdd = index === AI_ACTIONS.length - 1 && AI_ACTIONS.length % 2 === 1;
            return (
              <button
                key={id}
                type="button"
                disabled={loading}
                onClick={() => handleRunAction(id)}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-left text-[12px] font-medium transition-colors cursor-pointer disabled:opacity-45 ${
                  isLastOdd ? 'col-span-2' : ''
                } ${
                  isSelected
                    ? 'border-[#E9B949] bg-[#FFFFFF] dark:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7]'
                    : 'border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#FFFFFF] dark:bg-[#1C1C1E] text-[#1D1D1F]/85 dark:text-[#F5F5F7]/85 hover:bg-[#E8E8ED]/60 dark:hover:bg-[#3A3A3C]/70'
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 shrink-0 ${
                    isSelected ? 'text-[#E9B949]' : 'text-[#86868B] dark:text-[#98989D]'
                  }`}
                  strokeWidth={1.75}
                />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Loading State */}
        {loading && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#FFFFFF] dark:bg-[#1C1C1E] px-3 py-2.5 text-[12px] text-[#86868B] dark:text-[#98989D]"
          >
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E9B949] shrink-0" />
            <span>Working on your note…</span>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#FFF5F5] dark:bg-[#3A1E1E] px-3 py-2.5 text-[12px] text-[#C41A16] dark:text-[#FF6961]"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Clean Text-Based Result Surface */}
        {result && !loading && (
          <div
            ref={responseCardRef}
            data-testid="ai-assistant-response"
            className="rounded-lg border border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#FFFFFF] dark:bg-[#1C1C1E] overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-[#E5E5EA] dark:border-[#3A3A3C] px-3 py-1.5">
              <span className="text-[11px] font-medium text-[#86868B] dark:text-[#98989D]">
                Response
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#86868B] hover:text-[#1D1D1F] dark:text-[#98989D] dark:hover:text-[#F5F5F7] cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-[#E9B949]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <div className="max-h-64 overflow-y-auto px-3 pt-2.5 pb-4 text-[12.5px] leading-relaxed text-[#1D1D1F] dark:text-[#F5F5F7] whitespace-pre-wrap">
              {result}
            </div>

            <div className="border-t border-[#E5E5EA] dark:border-[#3A3A3C] px-3 py-2">
              <button
                type="button"
                onClick={handleInsert}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-md bg-[#1D1D1F] dark:bg-[#F5F5F7] px-3 py-1.5 text-[12px] font-medium text-[#FFFFFF] dark:text-[#1D1D1F] hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>
                  {activeAction === 'suggest_title'
                    ? 'Apply as Title'
                    : 'Insert into Note'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
