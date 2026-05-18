export interface TableData {
  headers: string[];
  rows: string[][];
}

function parseRow(line: string): string[] {
  return line.split('|').slice(1, -1).map(s => s.trim());
}

function isSeparator(line: string): boolean {
  return /^\|[\s\-:|]+\|$/.test(line.trim());
}

export function parseGfmTable(md: string): TableData {
  const lines = md.split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length < 2) return { headers: [], rows: [] };
  const headers = parseRow(lines[0]);
  const dataLines = lines.slice(2).filter(l => !isSeparator(l));
  const rows = dataLines.map(parseRow);
  return { headers, rows };
}

export function renderGfmTable(data: TableData): string {
  const { headers, rows } = data;
  const headerRow = `| ${headers.join(' | ')} |`;
  const sepRow = `| ${headers.map(() => '---').join(' | ')} |`;
  const dataRows = rows.map(row => `| ${row.join(' | ')} |`);
  return [headerRow, sepRow, ...dataRows].join('\n');
}
