/** Formatacao em pt-BR para as telas (o app nao registra locale do Angular). */
export const numero = (valor: number | null | undefined, casas = 2): string =>
  (valor ?? 0).toLocaleString('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });

export const moeda = (valor: number | null | undefined): string =>
  (valor ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** 2026-12-01 -> 01/12/2026 (sem passar por Date, que mudaria o dia pelo fuso). */
export const data = (iso: string | null | undefined): string => {
  if (!iso) return '';
  const [a, m, d] = iso.slice(0, 10).split('-');
  return d && m && a ? `${d}/${m}/${a}` : iso;
};
