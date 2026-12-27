import { describe, expect, it } from 'vitest';
import {
  normalizeMarkdownNewlines,
  parseInlineFormatting,
  parseMarkdownBlocks,
} from '../apps/storefront/src/lib/markdown';

describe('markdown parser (guide articles)', () => {
  it('normalizes CRLF and CR line endings to LF', () => {
    expect(normalizeMarkdownNewlines('a\r\n\r\nb\rc')).toBe('a\n\nb\nc');
  });

  it('splits headings, paragraphs, and lists correctly when input uses CRLF', () => {
    const md = [
      '## Two Formats, One Mineral Ingredient',
      '',
      'Whether you pick up an Alumist **Crystal Roll-On Stick** or *Spray Deo*:',
      '',
      '## How a Liquid Alum Spray Deo Works',
      '',
      '- **Touch-free:** Nothing rubs skin.',
      '- **Even mist:** Light coverage.',
      '',
      '1. Start with clean skin.',
      '2. Hold 15 cm away.',
    ].join('\r\n');

    const blocks = parseMarkdownBlocks(md);
    expect(blocks.map((b) => b.type)).toEqual(['h2', 'p', 'h2', 'ul', 'ol']);
    expect(blocks[0]).toEqual({
      type: 'h2',
      inlines: [{ type: 'text', value: 'Two Formats, One Mineral Ingredient' }],
    });
    expect(blocks[3]?.type).toBe('ul');
    if (blocks[3]?.type === 'ul') {
      expect(blocks[3].items).toHaveLength(2);
    }
    expect(blocks[4]?.type).toBe('ol');
    if (blocks[4]?.type === 'ol') {
      expect(blocks[4].items).toHaveLength(2);
    }
  });

  it('handles heading immediately followed by list without blank lines', () => {
    const md = '### Checklist\n- First item\n- Second item\nParagraph after.';
    const blocks = parseMarkdownBlocks(md);
    expect(blocks.map((b) => b.type)).toEqual(['h3', 'ul', 'p']);
  });

  it('parses bold and italic inline formatting cleanly', () => {
    expect(parseInlineFormatting('Core is **potassium alum** (*phitkari*).')).toEqual([
      { type: 'text', value: 'Core is ' },
      { type: 'strong', value: 'potassium alum' },
      { type: 'text', value: ' (' },
      { type: 'em', value: 'phitkari' },
      { type: 'text', value: ').' },
    ]);
  });
});
