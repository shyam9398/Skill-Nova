export type PythonDownloadExtension = 'py' | 'txt';

const DEFAULT_PYTHON_FILENAME = 'my_python_program';

/**
 * Produces a safe base filename from a saved program title,
 * falling back to `my_python_program` when untitled or invalid.
 */
export function sanitizeDownloadBaseName(title?: string | null): string {
  if (!title || !title.trim()) {
    return DEFAULT_PYTHON_FILENAME;
  }

  // Strip a redundant trailing .py / .txt suffix if already included in the title
  const withoutExt = title.trim().replace(/\.(py|txt)$/i, '');

  const forbiddenChars = new Set(['<', '>', ':', '"', '/', '\\', '|', '?', '*']);
  const cleanedChars = Array.from(withoutExt)
    .filter((ch) => ch.charCodeAt(0) >= 32 && !forbiddenChars.has(ch))
    .join('');

  const sanitized = cleanedChars
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[._]+|[._]+$/g, '')
    .slice(0, 100);

  return sanitized || DEFAULT_PYTHON_FILENAME;
}

/**
 * Builds the full download filename with `.py` or `.txt` extension.
 */
export function buildDownloadFilename(
  title: string | null | undefined,
  extension: PythonDownloadExtension,
): string {
  return `${sanitizeDownloadBaseName(title)}.${extension}`;
}

/**
 * Triggers a browser file download of the exact editor Python code
 * without altering whitespace, indentation, comments, or line breaks.
 */
export function downloadPythonCodeFile(params: {
  code: string;
  title?: string | null;
  extension: PythonDownloadExtension;
}): { success: boolean; filename?: string; error?: string } {
  const { code, title, extension } = params;

  if (!code || code.trim().length === 0) {
    return {
      success: false,
      error: 'There is no code in the editor to download. Write some Python code first.',
    };
  }

  const filename = buildDownloadFilename(title, extension);
  const mimeType =
    extension === 'py' ? 'text/x-python;charset=utf-8' : 'text/plain;charset=utf-8';

  try {
    const blob = new Blob([code], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Delay revocation slightly so desktop and mobile browsers finish reading the Blob
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);

    return { success: true, filename };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Unable to download code file in this browser.',
    };
  }
}
