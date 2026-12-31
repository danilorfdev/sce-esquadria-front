import { Cor } from '../../core/cores-api';
import { ComponenteItem, Obra, ResultadoObra, ResultadoPreco } from '../../core/obras-api';
import { Parametros } from '../../core/parametros-api';

/** Relatorios da obra (os do menu de relatorios do SCE antigo). */
export type TipoRelatorio =
  | 'planilha-orcamento'
  | 'espelho'
  | 'espelho-resumido'
  | 'planilha-medicao'
  | 'analise-custo'
  | 'analise-custo-resumo'
  | 'acessorios'
  | 'folha-corte'
  | 'orientacao-corte'
  | 'cortes-medida'
  | 'barras'
  | 'barras-item'
  | 'sobras'
  | 'corte-vidro'
  | 'composicao'
  | 'etiquetas';

export interface InfoRelatorio {
  tipo: TipoRelatorio;
  grupo: 'Orçamento' | 'Custos' | 'Produção';
  nome: string;
  descricao: string;
  icone: string;
  /** Usa o preco de venda formado (aba "Preco de venda" do calculo). */
  usaPreco?: boolean;
}

export const RELATORIOS: InfoRelatorio[] = [
  {
    tipo: 'planilha-orcamento',
    grupo: 'Orçamento',
    nome: 'Planilha de orçamento',
    descricao: 'Proposta para o cliente: itens, medidas, preço unitário e total por extenso.',
    icone: 'bi-file-earmark-text',
    usaPreco: true,
  },
  {
    tipo: 'espelho',
    grupo: 'Orçamento',
    nome: 'Espelho da obra',
    descricao: 'Cada item com especificação, medidas auxiliares, pesos e m², para aprovação.',
    icone: 'bi-layout-text-sidebar',
  },
  {
    tipo: 'espelho-resumido',
    grupo: 'Orçamento',
    nome: 'Espelho resumido',
    descricao: 'Uma linha por item, com peso líquido e bruto. Serve para conferência.',
    icone: 'bi-list-columns',
  },
  {
    tipo: 'planilha-medicao',
    grupo: 'Orçamento',
    nome: 'Planilha de medição',
    descricao: 'Ficha de cada item com linhas em branco para medir na obra.',
    icone: 'bi-rulers',
  },
  {
    tipo: 'analise-custo',
    grupo: 'Custos',
    nome: 'Análise de custo',
    descricao: 'Pesos, mão de obra, acessórios e vidros por item; perda, venda e lucro.',
    icone: 'bi-graph-up',
    usaPreco: true,
  },
  {
    tipo: 'analise-custo-resumo',
    grupo: 'Custos',
    nome: 'Análise de custo resumo',
    descricao: 'Alumínio por tipo (sólido, tubular, ventilado) e os demais custos da obra.',
    icone: 'bi-clipboard-data',
  },
  {
    tipo: 'acessorios',
    grupo: 'Custos',
    nome: 'Acessórios',
    descricao: 'Sintético, arredondado por embalagem e analítico por item.',
    icone: 'bi-nut',
  },
  {
    tipo: 'folha-corte',
    grupo: 'Produção',
    nome: 'Folha de corte',
    descricao: 'Por item: perfis, acessórios e vidros, com campo de conferência e rubricas.',
    icone: 'bi-scissors',
  },
  {
    tipo: 'orientacao-corte',
    grupo: 'Produção',
    nome: 'Orientação de corte',
    descricao: 'Por perfil e cor: quantas barras separar e como cortar cada uma.',
    icone: 'bi-signpost-split',
  },
  {
    tipo: 'cortes-medida',
    grupo: 'Produção',
    nome: 'Cortes por medida',
    descricao: 'Todos os cortes iguais somados, com as esquadrias de cada um.',
    icone: 'bi-sort-numeric-down-alt',
  },
  {
    tipo: 'barras',
    grupo: 'Produção',
    nome: 'Resumo do cálculo de barras',
    descricao: 'Barras por perfil e cor, peso, sobras e percentual de perda.',
    icone: 'bi-bar-chart-steps',
  },
  {
    tipo: 'barras-item',
    grupo: 'Produção',
    nome: 'Barras por item',
    descricao: 'Quantas barras cada item abriu e o peso bruto delas.',
    icone: 'bi-diagram-3',
  },
  {
    tipo: 'sobras',
    grupo: 'Produção',
    nome: 'Relação de sobras',
    descricao: 'Sobras que ficam de cada perfil, com custo e valor de sucata.',
    icone: 'bi-recycle',
  },
  {
    tipo: 'corte-vidro',
    grupo: 'Produção',
    nome: 'Corte de vidro / ACM',
    descricao: 'Peças de vidro e chapa por material, com medidas e m².',
    icone: 'bi-window',
  },
  {
    tipo: 'composicao',
    grupo: 'Produção',
    nome: 'Composição da obra',
    descricao: 'As linhas de cada item: material, quantidade, fórmulas e condições.',
    icone: 'bi-list-nested',
  },
  {
    tipo: 'etiquetas',
    grupo: 'Produção',
    nome: 'Etiquetas',
    descricao: 'Etiquetas de esquadria (uma por peça) e de vidro.',
    icone: 'bi-tags',
  },
];

/** Tudo o que os relatorios usam, carregado uma vez. */
export interface DadosRelatorio {
  obra: Obra;
  calculo: ResultadoObra;
  parametros: Parametros;
  /** Data URL da logo da empresa. */
  logo: string | null;
  cores: Cor[];
  preco: ResultadoPreco | null;
  /** So no relatorio de composicao. */
  composicao: (ComponenteItem & { item: { id: number; numero: number } })[] | null;
}

/** Opcoes que a barra do relatorio liga e desliga. */
export interface OpcoesRelatorio {
  /** Planilha de orcamento com pesos (planilha de especificacao do SCE antigo). */
  comPesos: boolean;
  /** Folha de corte com as rubricas de producao (sem = folha para conferencia). */
  comRubricas: boolean;
  /** 0 = todos os itens. */
  item: number;
  /** Folha de corte: perfis, acessorios e vidros. */
  partes: { perfis: boolean; acessorios: boolean; vidros: boolean };
  /** Acessorios: sintetico, por embalagem ou por item. */
  modoAcessorios: 'sintetico' | 'embalagem' | 'item';
  /** Etiquetas de esquadria ou de vidro. */
  modoEtiquetas: 'esquadria' | 'vidro';
}

export const OPCOES_PADRAO: OpcoesRelatorio = {
  comPesos: false,
  comRubricas: true,
  item: 0,
  partes: { perfis: true, acessorios: true, vidros: true },
  modoAcessorios: 'sintetico',
  modoEtiquetas: 'esquadria',
};

/** Nomes das categorias de peso. */
export const NOME_CATEGORIA: Record<string, string> = {
  solidoNatural: 'Sólido natural',
  solidoBeneficiado: 'Sólido beneficiado',
  tubularNatural: 'Tubular natural',
  tubularBeneficiado: 'Tubular beneficiado',
  ventilado: 'Ventilado',
};

/** S, T ou V, como na coluna S/T/V do SCE antigo. */
export const LETRA_CATEGORIA: Record<string, string> = {
  solidoNatural: 'S',
  solidoBeneficiado: 'S',
  tubularNatural: 'T',
  tubularBeneficiado: 'T',
  ventilado: 'V',
};
