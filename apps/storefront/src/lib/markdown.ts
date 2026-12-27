export type InlineSegment =
  | { type: 'text'; value: string }
  | { type: 'strong'; value: string }
  | { type: 'em'; value: string };

export type MarkdownBlock =
  | { type: 'h2'; inlines: InlineSegment[] }
  | { type: 'h3'; inlines: InlineSegment[] }
  | { type: 'blockquote'; inlines: InlineSegment[] }
  | { type: 'ul'; items: InlineSegment[][] }
  | { type: 'ol'; items: InlineSegment[][] }
  | { type: 'p'; inlines: InlineSegment[] };

/**
 * Normalizes Windows (CRLF) and legacy Mac (CR) line endings to LF so
 * block splitting works identically whether content comes from Postgres,
 * admin textareas, or static seed files.
 */
export function normalizeMarkdownNewlines(markdown: string): string {
  return markdown.replace(/\r\n?/g, '\n');
}

export function parseInlineFormatting(text: string): InlineSegment[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean);
  return parts.map((part) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return { type: 'strong', value: part.slice(2, -2) };
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return { type: 'em', value: part.slice(1, -1) };
    }
    return { type: 'text', value: part };
  });
}

/**
 * Parses safe subset of markdown into structured blocks.
 * Handles CRLF/CR line endings and single-newline transitions between
 * headings, lists, blockquotes, and paragraphs without collapsing text.
 */
export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const normalized = normalizeMarkdownNewlines(markdown);
  const rawLines = normalized.split('\n');
  const blocks: MarkdownBlock[] = [];

  let i = 0;
  while (i < rawLines.length) {
    const line = rawLines[i]!.trim();
    if (!line) {
      i += 1;
      continue;
    }

    if (line.startsWith('### ')) {
      blocks.push({ type: 'h3', inlines: parseInlineFormatting(line.slice(4).trim()) });
      i += 1;
      continue;
    }

    if (line.startsWith('## ')) {
      blocks.push({ type: 'h2', inlines: parseInlineFormatting(line.slice(3).trim()) });
      i += 1;
      continue;
    }

    if (line.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < rawLines.length) {
        const ql = rawLines[i]!.trim();
        if (!ql.startsWith('> ')) break;
        quoteLines.push(ql.replace(/^>\s*/, ''));
        i += 1;
      }
      blocks.push({ type: 'blockquote', inlines: parseInlineFormatting(quoteLines.join(' ')) });
      continue;
    }

    if (line.startsWith('- ')) {
      const items: InlineSegment[][] = [];
      while (i < rawLines.length) {
        const ll = rawLines[i]!.trim();
        if (!ll.startsWith('- ')) break;
        items.push(parseInlineFormatting(ll.slice(2).trim()));
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: InlineSegment[][] = [];
      while (i < rawLines.length) {
        const ll = rawLines[i]!.trim();
        if (!/^\d+\.\s+/.test(ll)) break;
        items.push(parseInlineFormatting(ll.replace(/^\d+\.\s+/, '').trim()));
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    const paraLines: string[] = [];
    while (i < rawLines.length) {
      const pl = rawLines[i]!.trim();
      if (
        !pl ||
        pl.startsWith('## ') ||
        pl.startsWith('### ') ||
        pl.startsWith('> ') ||
        pl.startsWith('- ') ||
        /^\d+\.\s+/.test(pl)
      ) {
        break;
      }
      paraLines.push(pl);
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'p', inlines: parseInlineFormatting(paraLines.join(' ')) });
    }
  }

  return blocks;
}
