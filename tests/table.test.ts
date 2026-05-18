import { describe, it, expect } from 'vitest';
import { parseGfmTable, renderGfmTable, type TableData } from '$lib/utils/table';

const SIMPLE_TABLE = `| Name | Age |
| ---- | --- |
| Alice | 30 |
| Bob | 25 |`;

describe('parseGfmTable', () => {
  it('parses headers', () => {
    const data = parseGfmTable(SIMPLE_TABLE);
    expect(data.headers).toEqual(['Name', 'Age']);
  });

  it('parses rows', () => {
    const data = parseGfmTable(SIMPLE_TABLE);
    expect(data.rows).toEqual([['Alice', '30'], ['Bob', '25']]);
  });

  it('handles trailing whitespace in cells', () => {
    const table = `|  Name  |  Score  |\n| ------ | ------- |\n|  Alice  |  100  |`;
    const data = parseGfmTable(table);
    expect(data.headers).toEqual(['Name', 'Score']);
    expect(data.rows[0]).toEqual(['Alice', '100']);
  });
});

describe('renderGfmTable', () => {
  it('renders header row', () => {
    const data: TableData = { headers: ['A', 'B'], rows: [] };
    const out = renderGfmTable(data);
    expect(out).toContain('| A | B |');
  });

  it('renders separator row', () => {
    const data: TableData = { headers: ['A', 'B'], rows: [] };
    const out = renderGfmTable(data);
    expect(out).toContain('| --- | --- |');
  });

  it('renders data rows', () => {
    const data: TableData = { headers: ['Name', 'Age'], rows: [['Alice', '30']] };
    const out = renderGfmTable(data);
    expect(out).toContain('| Alice | 30 |');
  });

  it('round-trips parse → render → parse', () => {
    const original = parseGfmTable(SIMPLE_TABLE);
    const rendered = renderGfmTable(original);
    const reparsed = parseGfmTable(rendered);
    expect(reparsed.headers).toEqual(original.headers);
    expect(reparsed.rows).toEqual(original.rows);
  });
});
