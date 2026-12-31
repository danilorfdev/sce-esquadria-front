/** Sem acento e em minusculas, para a busca achar "Vidracaria" em "Vidraçaria". */
export const normalizar = (texto: string): string =>
  texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
