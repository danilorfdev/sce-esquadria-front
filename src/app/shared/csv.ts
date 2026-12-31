export type CelulaCsv = string | number | null;

function celula(v: CelulaCsv): string {
  if (v === null) return '';
  // Virgula decimal e sem separador de milhar: o Excel em portugues le como numero.
  if (typeof v === 'number') return String(v).replace('.', ',');
  // Texto comecado por = + - @ seria executado como formula pela planilha.
  const texto = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[";\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

/** CSV para o Excel em portugues: ponto e virgula, virgula decimal e marca de UTF-8 (acentos). */
export const montarCsv = (linhas: CelulaCsv[][]): string =>
  '\uFEFF' + linhas.map((l) => l.map(celula).join(';')).join('\r\n') + '\r\n';

export function baixarCsv(nome: string, linhas: CelulaCsv[][]): void {
  const url = URL.createObjectURL(
    new Blob([montarCsv(linhas)], { type: 'text/csv;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
