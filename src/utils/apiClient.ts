import type { AiAssistAction } from '../types/note';

export async function requestAiAssist(payload: {
  action: AiAssistAction;
  title: string;
  content: string;
  customPrompt?: string;
}): Promise<string> {
  const response = await fetch('/api/ai/assist', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      typeof data?.error === 'string'
        ? data.error
        : `Request failed (${response.status})`;
    throw new Error(message);
  }

  return typeof data?.result === 'string' ? data.result : '';
}
