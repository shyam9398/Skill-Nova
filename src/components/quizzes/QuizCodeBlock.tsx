import React, { useMemo, useState } from 'react';
import { Code2, Copy, Check } from 'lucide-react';
import { detectCodeLanguage } from '../../utils/quizCodeUtils';

type TokenKind = 'comment' | 'string' | 'keyword' | 'literal' | 'number' | 'operator' | 'plain';

interface CodeToken {
  kind: TokenKind;
  value: string;
}

const KEYWORD_SET = new Set([
  // Python
  'def', 'class', 'if', 'elif', 'else', 'for', 'while', 'return', 'import', 'from', 'as',
  'try', 'except', 'finally', 'raise', 'with', 'pass', 'break', 'continue', 'and', 'or',
  'not', 'in', 'is', 'lambda', 'yield', 'global', 'nonlocal', 'assert', 'del', 'async', 'await',
  // JS/TS/Java/C
  'const', 'let', 'var', 'function', 'switch', 'case', 'default', 'new', 'this', 'super',
  'extends', 'implements', 'interface', 'type', 'export', 'public', 'private', 'static', 'void',
  'int', 'float', 'double', 'char', 'boolean', 'struct', 'include',
  // SQL (matched uppercase or case-insensitively when needed)
  'SELECT', 'FROM', 'WHERE', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE', 'JOIN',
  'INNER', 'LEFT', 'RIGHT', 'ON', 'GROUP', 'BY', 'ORDER', 'HAVING', 'AS', 'LIMIT',
]);

const LITERAL_BUILTIN_SET = new Set([
  'True', 'False', 'None', 'true', 'false', 'null', 'undefined', 'NaN', 'Infinity',
  'print', 'len', 'range', 'input', 'str', 'int', 'float', 'bool', 'list', 'dict', 'set', 'tuple',
  'type', 'isinstance', 'enumerate', 'zip', 'sum', 'min', 'max', 'sorted', 'abs', 'round',
  'console', 'Math', 'Array', 'Object', 'String', 'Number', 'Boolean',
]);

const TOKEN_CLASSES: Record<TokenKind, string> = {
  comment: 'text-slate-500 dark:text-slate-400 italic',
  string: 'text-emerald-700 dark:text-emerald-300',
  keyword: 'text-violet-700 dark:text-violet-300 font-semibold',
  literal: 'text-sky-700 dark:text-sky-300',
  number: 'text-amber-700 dark:text-amber-300',
  operator: 'text-rose-700 dark:text-rose-300',
  plain: 'text-slate-900 dark:text-slate-100',
};

function tokenizeLine(line: string, language: string): CodeToken[] {
  if (!line) return [];
  const tokens: CodeToken[] = [];
  const isSql = language.toLowerCase() === 'sql';
  const commentPrefixRegex = isSql ? /^(--.*)$/ : /^(#.*|\/\/.*)$/;

  let i = 0;
  while (i < line.length) {
    const rest = line.slice(i);

    // Leading/inline comments
    const commentMatch = rest.match(commentPrefixRegex);
    if (commentMatch) {
      tokens.push({ kind: 'comment', value: commentMatch[1] });
      break;
    }

    // String literals ('...', "...", `...`)
    if (rest[0] === '"' || rest[0] === "'" || rest[0] === '`') {
      const quote = rest[0];
      let j = 1;
      while (j < rest.length) {
        if (rest[j] === '\\') {
          j += 2;
          continue;
        }
        if (rest[j] === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      tokens.push({ kind: 'string', value: rest.slice(0, j) });
      i += j;
      continue;
    }

    // Numbers
    const numMatch = rest.match(/^\b\d+(?:\.\d+)?\b/);
    if (numMatch) {
      tokens.push({ kind: 'number', value: numMatch[0] });
      i += numMatch[0].length;
      continue;
    }

    // Identifiers / Keywords / Builtins
    const idMatch = rest.match(/^[A-Za-z_][A-Za-z0-9_]*/);
    if (idMatch) {
      const word = idMatch[0];
      if (KEYWORD_SET.has(word) || (isSql && KEYWORD_SET.has(word.toUpperCase()))) {
        tokens.push({ kind: 'keyword', value: word });
      } else if (LITERAL_BUILTIN_SET.has(word)) {
        tokens.push({ kind: 'literal', value: word });
      } else {
        tokens.push({ kind: 'plain', value: word });
      }
      i += word.length;
      continue;
    }

    // Multi-char or single-char operators
    const opMatch = rest.match(/^(?:==|!=|<=|>=|=>|:=|\*\*|\/\/|&&|\|\||[=+\-*/%<>!]=?)/);
    if (opMatch) {
      tokens.push({ kind: 'operator', value: opMatch[0] });
      i += opMatch[0].length;
      continue;
    }

    // Plain whitespace or punctuation chunk
    const plainMatch = rest.match(/^[^"'`#/\w=+\-*/%<>!]+/);
    const chunk = plainMatch ? plainMatch[0] : rest[0];
    tokens.push({ kind: 'plain', value: chunk });
    i += chunk.length;
  }

  return tokens;
}

interface QuizCodeBlockProps {
  code?: string | null;
  language?: string | null;
  compact?: boolean;
  className?: string;
}

export const QuizCodeBlock: React.FC<QuizCodeBlockProps> = ({
  code,
  language,
  compact = false,
  className = '',
}) => {
  const [copied, setCopied] = useState(false);

  const normalizedCode = useMemo(() => {
    if (!code) return '';
    return code.replace(/\r\n/g, '\n').replace(/^\n+|\n+$/g, '');
  }, [code]);

  const resolvedLanguage = useMemo(
    () => detectCodeLanguage(normalizedCode, language),
    [normalizedCode, language]
  );

  const tokenizedLines = useMemo(() => {
    if (!normalizedCode) return [];
    return normalizedCode.split('\n').map(line => tokenizeLine(line, resolvedLanguage));
  }, [normalizedCode, resolvedLanguage]);

  if (!normalizedCode) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(normalizedCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  return (
    <div
      data-testid="quiz-code-block"
      className={`rounded-xl overflow-hidden border border-slate-200 dark:border-[#1E2E4A] bg-slate-50 dark:bg-[#080F1D] shadow-sm ${className}`}
    >
      <div className="flex items-center justify-between gap-2 px-3.5 py-2 bg-slate-100/90 dark:bg-[#0D1629] border-b border-slate-200 dark:border-[#1E2E4A]">
        <div className="flex items-center gap-2 min-w-0">
          <Code2 className="w-3.5 h-3.5 text-[#00A3FF] shrink-0" />
          <span
            data-testid="quiz-code-language"
            className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-sky-300"
          >
            {resolvedLanguage || 'CODE'}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
          aria-label="Copy code snippet"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre
        className={`m-0 overflow-x-auto font-mono ${
          compact ? 'px-3.5 py-3 text-xs leading-5' : 'px-4 py-3.5 text-[13px] md:text-sm leading-6'
        } whitespace-pre text-slate-900 dark:text-slate-100`}
        style={{ tabSize: 4 }}
      >
        <code>
          {tokenizedLines.map((lineTokens, lineIdx) => (
            <React.Fragment key={lineIdx}>
              {lineTokens.length === 0
                ? null
                : lineTokens.map((tok, tokIdx) => (
                    <span key={tokIdx} className={TOKEN_CLASSES[tok.kind]}>
                      {tok.value}
                    </span>
                  ))}
              {lineIdx < tokenizedLines.length - 1 ? '\n' : null}
            </React.Fragment>
          ))}
        </code>
      </pre>
    </div>
  );
};
