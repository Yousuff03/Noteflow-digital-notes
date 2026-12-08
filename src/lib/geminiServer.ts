import { GoogleGenAI, ThinkingLevel } from '@google/genai';

export type AiAssistAction =
  | 'summarize'
  | 'key_points'
  | 'revision'
  | 'bullets'
  | 'suggest_title'
  | 'explain_simple'
  | 'qa';

export const AI_ASSIST_ACTIONS: readonly AiAssistAction[] = [
  'summarize',
  'key_points',
  'revision',
  'bullets',
  'suggest_title',
  'explain_simple',
  'qa',
] as const;

const ACTION_INSTRUCTIONS: Record<AiAssistAction, string> = {
  summarize:
    'Write a clear, concise summary of this note in 1-2 tight paragraphs using clean plain text (no Markdown symbols like ** or #). Preserve the core facts without adding outside information.',
  key_points:
    'Extract the most important key points from this note as a crisp bullet list using "• " bullets in plain text (no Markdown symbols like ** or #).',
  revision:
    'Generate short, scannable revision notes structured with clear plain-text section titles and concise "• " bullet takeaways suitable for quick studying or review (no Markdown symbols like ** or #).',
  bullets:
    'Convert the prose and paragraphs in this note into clean, well-organized "• " bullet points in plain text while keeping all essential details (no Markdown symbols like ** or #).',
  suggest_title:
    'Suggest 1 ideal, clear, concise title for this note (maximum 8 words). Output ONLY the suggested title text on a single line with no quotes, numbering, or extra commentary.',
  explain_simple:
    'Explain any technical, dense, or complex concepts in this note in plain, everyday English using short sentences and concrete examples where helpful (no Markdown symbols like ** or #).',
  qa:
    'Generate 4 to 6 helpful study Questions and Answers directly grounded in this note. Format each item cleanly in plain text using "Q:" and "A:" lines with a blank line between items (no Markdown symbols like ** or #).',
};

let cachedClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'AI service is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets.'
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

function isTransientDemandError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('overloaded')
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runNoteAiAssist(params: {
  action: AiAssistAction;
  title: string;
  content: string;
  customPrompt?: string;
}): Promise<string> {
  const ai = getGeminiClient();
  const instruction = ACTION_INSTRUCTIONS[params.action];
  const noteContext = [
    params.title.trim() ? `Title: ${params.title.trim()}` : '',
    `Content:\n${params.content.trim()}`,
    params.customPrompt?.trim()
      ? `Additional user request: ${params.customPrompt.trim()}`
      : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const systemInstruction = `You are an expert writing and study assistant inside a digital notes workspace. ${instruction}`;

  const attempts: Array<{ model: string; thinkingLevel?: ThinkingLevel; delayMs: number }> = [
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, delayMs: 0 },
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, delayMs: 600 },
    { model: 'gemini-3.1-flash-lite', thinkingLevel: undefined, delayMs: 400 },
  ];

  let lastError: unknown = null;

  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
    try {
      const response = await ai.models.generateContent({
        model: attempt.model,
        contents: noteContext,
        config: {
          systemInstruction,
          ...(attempt.thinkingLevel
            ? { thinkingConfig: { thinkingLevel: attempt.thinkingLevel } }
            : {}),
        },
      });

      const text = response.text?.trim();
      if (text) {
        return text;
      }
      throw new Error('The AI assistant returned an empty response. Please try again.');
    } catch (error) {
      lastError = error;
      if (!isTransientDemandError(error)) {
        throw error;
      }
    }
  }

  throw lastError ?? new Error('AI assistant is temporarily busy. Please try again shortly.');
}
