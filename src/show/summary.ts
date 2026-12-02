// An unlisted reference is left as written, since a literal `&foo;` in the prose
// beats a wrong character.
const CHARACTER_REFERENCES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
};

const PARAGRAPH_BREAK = /<\/p\s*>|<br\s*\/?>/gi;

// Contents and all. Stripping the tags alone would leave the script's own text
// standing in the summary as if it were a sentence.
const NON_PROSE_ELEMENT = /<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;

// The quoted alternatives stop a `>` inside an attribute value (`<img alt="a>b">`)
// from ending the tag early and spilling the rest of the attributes into the prose.
const TAG = /<(?:[^>"']|"[^"]*"|'[^']*')*>/g;

/** Named (`&amp;`) or numeric (`&#39;`, `&#x27;`). */
const CHARACTER_REFERENCE = /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi;

const HIGHEST_CODE_POINT = 0x10ffff;

function decodeCharacterReferences(text: string): string {
  return text.replace(CHARACTER_REFERENCE, (reference, body: string) => {
    if (body.startsWith('#')) {
      const codePoint = body.startsWith('#x')
        ? Number.parseInt(body.slice(2), 16)
        : Number.parseInt(body.slice(1), 10);
      // `String.fromCodePoint` throws past the top of Unicode, and a summary
      // carrying one number too large should not take the page down with it.
      if (codePoint > HIGHEST_CODE_POINT) return reference;
      return String.fromCodePoint(codePoint);
    }
    return CHARACTER_REFERENCES[body.toLowerCase()] ?? reference;
  });
}

// Out comes text and not markup, so the Detail View never needs
// `dangerouslySetInnerHTML`. Tags go before references are decoded, so a
// `&lt;p&gt;` written into the prose stays the four characters the author meant.
export function summaryParagraphs(summary: string | null): string[] {
  if (!summary) return [];

  return (
    summary
      .replace(NON_PROSE_ELEMENT, '')
      .split(PARAGRAPH_BREAK)
      .map((piece) => decodeCharacterReferences(piece.replace(TAG, '')))
      // After decoding, so a `&nbsp;` is whitespace by the time it matters.
      .map((text) => text.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
  );
}
