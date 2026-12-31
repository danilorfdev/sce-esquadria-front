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

/** Valor resumido para numeros grandes: R$ 1,90 mi, R$ 61,2 mil, R$ 950. */
export const moedaCurta = (valor: number, casas?: number): string => {
  if (valor >= 999_950) return `R$ ${numero(valor / 1_000_000, casas ?? 2)} mi`;
  if (valor >= 1000) return `R$ ${numero(valor / 1000, casas ?? 1)} mil`;
  return `R$ ${numero(valor, 0)}`;
};

const MESES = 'jan fev mar abr mai jun jul ago set out nov dez'.split(' ');

/** 2026-12 ou 2026-12-02 -> dez */
export const nomeMes = (iso: string): string => MESES[Number(iso.slice(5, 7)) - 1] ?? '';

/** Dia local em AAAA-MM-DD (o toISOString viraria o dia a noite, pelo fuso). */
export const diaLocal = (d = new Date()): string =>
  [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');

/** 2026-12-02 -> 2 dez. (com o ano quando nao e o atual) */
export const diaMes = (iso: string, agora = new Date()): string => {
  const ano = iso.slice(0, 4);
  const sufixo = ano === String(agora.getFullYear()) ? '' : ` ${ano}`;
  return `${Number(iso.slice(8, 10))} ${nomeMes(iso)}.${sufixo}`;
};

/** Momento em ISO -> "Hoje, 14:20", "Ontem, 17:05" ou "28 dez." */
export const quando = (iso: string, agora = new Date()): string => {
  const d = new Date(iso);
  const dia = diaLocal(d);
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const ontem = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() - 1);
  if (dia === diaLocal(agora)) return `Hoje, ${hora}`;
  if (dia === diaLocal(ontem)) return `Ontem, ${hora}`;
  return diaMes(dia, agora);
};
