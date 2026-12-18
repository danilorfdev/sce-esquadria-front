/** Mascaras e validacoes de documentos e telefones, usadas nos formularios. */

export const soDigitos = (valor: string): string => valor.replace(/\D/g, '');

/** (11) 91234-5678 ou (11) 1234-5678, conforme a quantidade de digitos. */
export function mascaraTelefone(valor: string): string {
  const d = soDigitos(valor).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  const meio = d.length > 10 ? 7 : 6;
  if (d.length <= meio) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, meio)}-${d.slice(meio)}`;
}

/** Junta os pedacos com os separadores, parando onde o texto acaba: 123.456.789-01 */
function comSeparadores(texto: string, cortes: number[], separadores: string[]): string {
  let saida = '';
  let inicio = 0;
  cortes.forEach((fim, i) => {
    if (texto.length > inicio) saida += (i ? separadores[i - 1] : '') + texto.slice(inicio, fim);
    inicio = fim;
  });
  return saida;
}

/** 000.000.000-00 */
export function mascaraCpf(valor: string): string {
  return comSeparadores(soDigitos(valor).slice(0, 11), [3, 6, 9, 11], ['.', '.', '-']);
}

/** CNPJ sem pontuacao. Aceita letras: desde julho de 2026 a Receita emite CNPJ alfanumerico. */
export function limparCnpj(valor: string): string {
  return valor
    .toUpperCase()
    .replace(/[^0-9A-Z]/g, '')
    .slice(0, 14);
}

/** 00.000.000/0000-00 */
export function mascaraCnpj(valor: string): string {
  return comSeparadores(limparCnpj(valor), [2, 5, 8, 12, 14], ['.', '.', '/', '-']);
}

/** 00000-000 */
export function mascaraCep(valor: string): string {
  return comSeparadores(soDigitos(valor).slice(0, 8), [5, 8], ['-']);
}

export function cpfValido(valor: string): boolean {
  const d = soDigitos(valor);
  if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
  for (const posicao of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < posicao; i++) soma += Number(d[i]) * (posicao + 1 - i);
    if (((soma * 10) % 11) % 10 !== Number(d[posicao])) return false;
  }
  return true;
}

export function cnpjValido(valor: string): boolean {
  const c = limparCnpj(valor);
  if (!/^[0-9A-Z]{12}\d{2}$/.test(c) || /^(.)\1+$/.test(c)) return false;
  for (const posicao of [12, 13]) {
    let soma = 0;
    let peso = posicao - 7;
    for (let i = 0; i < posicao; i++) {
      // Letra vale o codigo ASCII menos 48, como define a Receita; digito vale ele mesmo.
      soma += (c.charCodeAt(i) - 48) * peso;
      peso = peso === 2 ? 9 : peso - 1;
    }
    const resto = soma % 11;
    if ((resto < 2 ? 0 : 11 - resto) !== Number(c[posicao])) return false;
  }
  return true;
}
