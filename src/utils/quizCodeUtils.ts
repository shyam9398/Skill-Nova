export interface ParsedQuestionDisplay {
  questionText: string;
  code: string;
  language: string;
}

const LANGUAGE_LABELS: Record<string, string> = {
  py: 'Python',
  python: 'Python',
  python3: 'Python',
  js: 'JavaScript',
  javascript: 'JavaScript',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  sql: 'SQL',
  java: 'Java',
  c: 'C',
  cpp: 'C++',
  'c++': 'C++',
  html: 'HTML',
  css: 'CSS',
  json: 'JSON',
  bash: 'Bash',
  sh: 'Shell',
};

export function normalizeCodeLanguage(lang?: string | null): string {
  const cleaned = (lang || '').trim().toLowerCase();
  if (!cleaned) return '';
  return LANGUAGE_LABELS[cleaned] || cleaned.toUpperCase();
}

export function detectCodeLanguage(code?: string | null, explicitLang?: string | null): string {
  const normalizedExplicit = normalizeCodeLanguage(explicitLang);
  if (normalizedExplicit) return normalizedExplicit;

  const src = (code || '').trim();
  if (!src) return '';

  if (
    /^\s*(?:def|class|import|from)\s+\w+/m.test(src) ||
    /\b(?:print|elif|None|True|False|len|range|input)\b/.test(src) ||
    /^\s*(?:if|for|while|elif|else|try|except)\b.*:\s*(?:#.*)?$/m.test(src)
  ) {
    return 'Python';
  }

  if (/^\s*(?:SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|WITH)\b[\s\S]*\b(?:FROM|INTO|TABLE|SET|WHERE)\b/i.test(src)) {
    return 'SQL';
  }

  if (
    /\b(?:const|let|var|function|console\.log|export|=>)\b/.test(src) ||
    /^\s*\/\/.*/m.test(src)
  ) {
    return /\b(?:interface|type\s+\w+\s*=|:\s*(?:string|number|boolean))\b/.test(src)
      ? 'TypeScript'
      : 'JavaScript';
  }

  if (/#include\s*<|std::cout|\bprintf\s*\(/.test(src)) return 'C++';
  if (/\bpublic\s+(?:static\s+void\s+main|class)\b|System\.out\.print/.test(src)) return 'Java';

  return 'Code';
}

export function looksLikeCodeBlock(text?: string | null): boolean {
  const src = (text || '').replace(/\r\n/g, '\n');
  if (!src.trim()) return false;

  const lines = src.split('\n');
  const hasIndentation = lines.some(l => /^(?: {2,}|\t)\S/.test(l));
  const hasAssignment = lines.some(l => /^\s*[A-Za-z_]\w*(?:\s*\[[^\]]+\])?\s*=[^=]/.test(l));
  const hasSyntaxKeywords =
    /\b(?:def|class|elif|print|return|import|from|const|let|var|function|console\.log|SELECT|FROM|WHERE|public\s+class|#include)\b/.test(src) ||
    /^\s*(?:if|for|while|else|try|except|switch|case)\b.*[:{]/m.test(src);
  const hasComment = lines.some(l => /^\s*(?:#|\/\/|\/\*|--)/.test(l));
  const hasCodePunctuation = /[{}();]$/.test(src.trim()) || /:\s*(?:\n|$)/.test(src);

  return hasIndentation || hasAssignment || hasSyntaxKeywords || hasComment || hasCodePunctuation;
}

/**
 * Extracts question prose and any associated code snippet cleanly without mutating whitespace inside code.
 * Supports dedicated `code_snippet` fields as well as fallback fenced markdown blocks embedded in question text.
 */
export function extractQuestionAndCode(
  question: string,
  codeSnippet?: string | null,
  codeLanguage?: string | null
): ParsedQuestionDisplay {
  const rawQuestion = (question || '').replace(/\r\n/g, '\n');
  const rawSnippet = (codeSnippet || '').replace(/\r\n/g, '\n');

  if (rawSnippet.trim().length > 0) {
    return {
      questionText: rawQuestion.trim(),
      code: rawSnippet.replace(/^\n+|\n+$/g, ''),
      language: detectCodeLanguage(rawSnippet, codeLanguage),
    };
  }

  const fencedMatch = rawQuestion.match(/```([a-zA-Z0-9_+#-]*)\n([\s\S]*?)```/);
  if (fencedMatch) {
    const extractedCode = fencedMatch[2].replace(/^\n+|\n+$/g, '');
    const before = rawQuestion.slice(0, fencedMatch.index ?? 0).trim();
    const after = rawQuestion.slice((fencedMatch.index ?? 0) + fencedMatch[0].length).trim();
    const questionText = [before, after].filter(Boolean).join('\n');
    return {
      questionText: questionText || 'Analyze the following code:',
      code: extractedCode,
      language: detectCodeLanguage(extractedCode, codeLanguage || fencedMatch[1]),
    };
  }

  return {
    questionText: rawQuestion.trim(),
    code: '',
    language: '',
  };
}
