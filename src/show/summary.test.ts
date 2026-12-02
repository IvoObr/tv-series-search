import { describe, expect, it } from 'vitest';
import { summaryParagraphs } from './summary';

// A pure function, and the piece that decides whether markup reaches the output.
// Driven through a mounted view it would read as a test about the Detail View.
describe('reducing a show summary to plain text', () => {
  it('keeps the prose of a single paragraph and drops its markup', () => {
    expect(
      summaryParagraphs(
        '<p><b>Girls</b> is a comic look at the assorted humiliations and rare triumphs of a group of girls in their early 20s.</p>',
      ),
    ).toEqual([
      'Girls is a comic look at the assorted humiliations and rare triumphs of a group of girls in their early 20s.',
    ]);
  });

  it('separates the paragraphs of a multi-paragraph summary', () => {
    expect(summaryParagraphs('<p>First paragraph.</p><p>Second paragraph.</p>')).toEqual([
      'First paragraph.',
      'Second paragraph.',
    ]);
  });

  it('decodes the character references TVMaze writes into its summaries', () => {
    expect(
      summaryParagraphs(
        '<p>Tom &amp; Jerry&#39;s &quot;friendship&quot;&nbsp;&mdash; &lt;ish&gt;</p>',
      ),
    ).toEqual(['Tom & Jerry\'s "friendship" — <ish>']);
  });

  it('leaves no markup behind, whatever the summary contains', () => {
    expect(
      summaryParagraphs(
        '<p>Harmless.<script>alert("x")</script><img src=x onerror="alert(1)"></p>',
      ),
    ).toEqual(['Harmless.']);
  });

  it('ends a tag at its own close, not at a greater-than inside an attribute', () => {
    expect(summaryParagraphs('<p>Before <img alt="a>b" onerror="x"> after.</p>')).toEqual([
      'Before after.',
    ]);
  });

  it('has nothing to show for a summary that is absent, empty, or markup alone', () => {
    expect(summaryParagraphs(null)).toEqual([]);
    expect(summaryParagraphs('')).toEqual([]);
    expect(summaryParagraphs('<p></p>')).toEqual([]);
    expect(summaryParagraphs('<p>  &nbsp; </p>')).toEqual([]);
  });

  it('leaves a numeric reference past the top of Unicode exactly as written', () => {
    expect(summaryParagraphs('<p>Nothing at &#1114112; here.</p>')).toEqual([
      'Nothing at &#1114112; here.',
    ]);
  });

  it('collapses the line breaks and indentation of a wrapped summary', () => {
    expect(summaryParagraphs('<p>\n  One sentence,\n  wrapped over lines.\n</p>')).toEqual([
      'One sentence, wrapped over lines.',
    ]);
  });
});
