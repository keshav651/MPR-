import ExcelJS from 'exceljs';

async function main() {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.readFile('templates/mpr-template.xlsx');
  const ws = wb.worksheets[0];
  console.log('Sheet:', ws.name, 'Rows:', ws.rowCount, 'Cols:', ws.columnCount);
  console.log('PageSetup:', JSON.stringify(ws.pageSetup));
  console.log('Columns:');
  for (let c = 1; c <= 21; c++) {
    const col = ws.getColumn(c);
    console.log(`  Col ${c} (${col.letter}): width=${col.width}`);
  }
  console.log('\nRow heights & key cell styles (A..I):');
  for (let r = 1; r <= 123; r++) {
    const row = ws.getRow(r);
    const info: string[] = [];
    for (let c = 1; c <= 9; c++) {
      const cell = row.getCell(c);
      if (cell.isMerged && cell.master.address !== cell.address) continue;
      const parts: string[] = [];
      if (cell.numFmt && cell.numFmt !== 'General') parts.push(`nf="${cell.numFmt}"`);
      if (cell.font?.bold) parts.push('B');
      if (cell.font?.size) parts.push(`sz=${cell.font.size}`);
      if (cell.fill && cell.fill.type === 'pattern' && cell.fill.fgColor) {
        parts.push(`fill=${JSON.stringify(cell.fill.fgColor)}`);
      }
      if (cell.alignment?.horizontal || cell.alignment?.vertical || cell.alignment?.wrapText) {
        parts.push(`al=${cell.alignment.horizontal ?? ''}/${cell.alignment.vertical ?? ''}${cell.alignment.wrapText ? '/W' : ''}`);
      }
      if (parts.length > 0) {
        info.push(`${cell.address}[${parts.join(',')}]`);
      }
    }
    console.log(`R${String(r).padStart(3, '0')} h=${row.height ?? 'auto'}: ${info.join(' ')}`);
  }
}

main().catch(console.error);
