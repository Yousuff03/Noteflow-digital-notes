import { Download, FileText, Moon, Sun, X } from 'lucide-react';
import type { ThemeMode } from '../types/note';

interface SettingsModalProps {
  open: boolean;
  theme: ThemeMode;
  totalNotesCount: number;
  onClose: () => void;
  onToggleTheme: () => void;
  onExportAllPdf: () => void;
  onExportAllTxt: () => void;
}

export function SettingsModal({
  open,
  theme,
  totalNotesCount,
  onClose,
  onToggleTheme,
  onExportAllPdf,
  onExportAllTxt,
}: SettingsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-[420px] rounded-xl border border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#FFFFFF] dark:bg-[#2C2C2E] shadow-xl overflow-hidden">
        {/* Native macOS Sheet Header */}
        <div className="flex items-center justify-between border-b border-[#E5E5EA] dark:border-[#3A3A3C] px-5 py-3.5">
          <h2 className="text-[15px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[#86868B] hover:bg-[#F5F5F7] hover:text-[#1D1D1F] dark:text-[#98989D] dark:hover:bg-[#3A3A3C] dark:hover:text-[#F5F5F7] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Appearance */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[13px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                Appearance
              </p>
              <p className="text-[12px] text-[#86868B] dark:text-[#98989D]">
                Switch between Light and Dark mode
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#F5F5F7] dark:bg-[#3A3A3C] px-3 py-1.5 text-[12.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#E8E8ED] dark:hover:bg-[#48484A] transition-colors cursor-pointer shrink-0"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-[#E9B949]" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-[#86868B]" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>

          <div className="h-px bg-[#E5E5EA] dark:bg-[#3A3A3C]" />

          {/* Export All */}
          <div className="space-y-2.5">
            <div>
              <h3 className="text-[13px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                Export All Notes
              </h3>
              <p className="text-[12px] text-[#86868B] dark:text-[#98989D]">
                Download all {totalNotesCount}{' '}
                {totalNotesCount === 1 ? 'saved note' : 'saved notes'} with dates and
                formatting.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onExportAllPdf}
                disabled={totalNotesCount === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#F5F5F7] dark:bg-[#3A3A3C] px-3 py-1.5 text-[12.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#E8E8ED] dark:hover:bg-[#48484A] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-[#86868B] dark:text-[#98989D]" />
                <span>Export All as PDF</span>
              </button>
              <button
                type="button"
                onClick={onExportAllTxt}
                disabled={totalNotesCount === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#F5F5F7] dark:bg-[#3A3A3C] px-3 py-1.5 text-[12.5px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#E8E8ED] dark:hover:bg-[#48484A] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5 text-[#86868B] dark:text-[#98989D]" />
                <span>Export All as TXT</span>
              </button>
            </div>
          </div>

          <div className="h-px bg-[#E5E5EA] dark:bg-[#3A3A3C]" />

          {/* Local Storage Note */}
          <div>
            <p className="text-[13px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
              Storage
            </p>
            <p className="mt-0.5 text-[12px] text-[#86868B] dark:text-[#98989D]">
              Notes are saved automatically in this browser&apos;s local storage and remain
              available offline.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
