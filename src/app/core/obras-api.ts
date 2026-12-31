import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from './api';
import { Cliente } from './clientes-api';
import { Componente, DadosComponente, Esquadria } from './esquadrias-api';
import { Material } from './materiais-api';

/** Medidas auxiliares do item (A..J, X..Z), alem de L e H. */
export const AUXILIARES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'i', 'j', 'x', 'y', 'z'] as const;
export type Auxiliar = (typeof AUXILIARES)[number];

export interface CorObra {
  corCodigo: string;
  valorKg: number;
}

export interface DadosObra {
  numero?: string;
  nome: string;
  clienteId: number | null;
  nomeCliente: string | null;
  aosCuidados: string | null;
  endereco: string | null;
  telefone: string | null;
  data: string | null;
  valorKgSolido: number;
  valorKgTubular: number;
  valorKgVentilado: number;
  acrescimoPeso: number;
  fornecedor: number;
  observacoes: string | null;
  cores: CorObra[];
}

export type DadosItem = {
  esquadriaId: number;
  contramarcoId: number | null;
  tipo: string | null;
  quantidade: number;
  largura: number;
  altura: number;
  m: number | null;
  n: number | null;
  o: string | null;
  p: string | null;
  q: string | null;
  r: string | null;
  corCodigo: string | null;
  vidroId: number | null;
  localizacao: string | null;
  maoObraFabricacao: number;
  maoObraInstalacao: number;
  valorAcessorio: number;
  calcula: boolean;
  observacao: string | null;
} & Record<Auxiliar, number | null>;

export type ResumoEsquadriaItem = Pick<
  Esquadria,
  'id' | 'codigo' | 'descricao' | 'serie' | 'larguraMin' | 'larguraMax' | 'alturaMin' | 'alturaMax'
>;

export interface ItemObra extends DadosItem {
  id: number;
  numero: number;
  esquadria: ResumoEsquadriaItem;
  contramarco: ResumoEsquadriaItem | null;
  vidro: Material | null;
  /** Medida fora da tolerancia do modelo: nao impede salvar. */
  avisos: string[];
}

/** Andamento do orcamento. O dashboard so conta o que ja foi enviado. */
export type Situacao = 'elaboracao' | 'enviado' | 'aprovado' | 'recusado';

/** Nome na tela e cor da etiqueta (classes de tela.scss). */
export const SITUACOES: Record<Situacao, { nome: string; classe: string }> = {
  elaboracao: { nome: 'Em elaboração', classe: '' },
  enviado: { nome: 'Enviado', classe: 'g01' },
  aprovado: { nome: 'Aprovado', classe: 'verde' },
  recusado: { nome: 'Recusado', classe: 'g02' },
};

export interface SituacaoObra {
  situacao: Situacao;
  /** Valor de venda gravado no envio. */
  valorEnviado: number | null;
  enviadoEm: string | null;
  respondidoEm: string | null;
}

export interface Obra extends Omit<DadosObra, 'numero'>, SituacaoObra {
  id: number;
  numero: string;
  cliente: Cliente | null;
  itens: ItemObra[];
  criadoEm: string;
  atualizadoEm: string;
}

export type ResumoObra = Omit<Obra, 'itens' | 'cores'> & { totalItens: number };

/** E = linha da esquadria, C = linha do contramarco. */
export type OrigemComponente = 'E' | 'C';
export interface ComponenteItem extends Componente {
  origem: OrigemComponente;
}
export type DadosComponenteItem = DadosComponente & { origem: OrigemComponente };

// ---- Calculo (src/calculo/calculo.service.ts) ----
export type CategoriaPeso =
  'solidoNatural' | 'solidoBeneficiado' | 'tubularNatural' | 'tubularBeneficiado' | 'ventilado';
export type Pesos = Record<CategoriaPeso, number> & { total: number };
export interface Valores {
  aluminio: number;
  beneficiamento: number;
  acessorios: number;
  acessorioExtra: number;
  vidros: number;
  maoObraFabricacao: number;
  maoObraInstalacao: number;
  total: number;
}
export interface RefMaterial {
  id: number;
  codigo: string;
  descricao: string;
}
export interface Corte {
  material: RefMaterial;
  cor: string;
  medida: number;
  angulo: string | null;
  quantidade: number;
  pesoKg: number;
  categoria: CategoriaPeso;
}

/** Corte de um item, com os dados da linha para a folha de corte. */
export interface CorteItem extends Corte {
  classe: string;
  uso: string | null;
  posicao: string | null;
  observacao: string | null;
}
export interface PecaVidro {
  material: RefMaterial;
  largura: number;
  altura: number;
  quantidade: number;
  m2: number;
  valor: number;
  espessuraMm: number | null;
}
export interface ItemAcessorio {
  material: RefMaterial;
  unidade: string | null;
  quantidade: number;
  porEmbalagem: number;
  embalagens: number;
  valor: number;
  /** R$ por unidade, sem IPI. */
  valorUnitario: number;
  ipiPercentual: number;
}
export interface ResultadoItem {
  itemId: number;
  numero: number;
  tipo: string | null;
  esquadria: string;
  descricao: string;
  quantidade: number;
  largura: number;
  altura: number;
  calcula: boolean;
  cortes: CorteItem[];
  vidros: (PecaVidro & { uso: string | null; uso2: string | null })[];
  acessorios: (ItemAcessorio & { classe: string })[];
  pesos: Pesos;
  valores: Valores;
  /** Peso das barras que o item abriu no aproveitamento. */
  pesosBrutos: Pesos;
  valorPorMetro: number;
  erros: string[];
  avisos: string[];
}

export interface LinhaPlano {
  item: number;
  medida: number;
  angulo: string | null;
  origem: 'barra' | 'sobra';
  comprimento: number;
  barras: number;
  cortesPorBarra: number;
  sobraMm: number;
}

export interface GrupoAproveitamento {
  materialId: number;
  codigo: string;
  descricao: string;
  cor: string;
  categoria: CategoriaPeso;
  comprimentoBarraMm: number;
  comprimentoUtilMm: number;
  barras: number;
  pesoLiquido: number;
  pesoBruto: number;
  sobras: { medida: number; quantidade: number }[];
  pesoSobras: number;
  perda: number;
  plano: LinhaPlano[];
  barrasPorItem: { item: number; barras: number; pesoBruto: number }[];
}

export interface BarrasEspeciais {
  codigo: string;
  cor: string;
  pesoLiquido: number;
  opcoes: { comprimentoMm: number; barras: number; pesoBruto: number; perda: number }[];
}

export interface Aproveitamento {
  pesosBrutos: Pesos;
  pesoSobras: number;
  perda: number;
  barras: number;
  valorAluminioBruto: number;
  valorBeneficiamentoBruto: number;
  valorPorMetro: number;
  valorSucata: number;
  grupos: GrupoAproveitamento[];
  barrasEspeciais: BarrasEspeciais[];
}

// ---- Formacao de preco (src/calculo/preco.ts) ----
export type MetodoPreco = 1 | 2 | 3 | 4 | 5 | 6 | 8 | 9 | 0;

/** Os metodos da tela de formacao de preco do SCE antigo. */
export const METODOS_PRECO: {
  valor: MetodoPreco;
  nome: string;
  campo: string;
  unidade: 'R$/kg' | '%';
}[] = [
  { valor: 1, nome: 'R$/kg sobre o peso líquido', campo: 'Valor do kg', unidade: 'R$/kg' },
  { valor: 2, nome: 'R$/kg sobre o peso bruto', campo: 'Valor do kg', unidade: 'R$/kg' },
  {
    valor: 3,
    nome: '% sobre os custos (peso bruto) + ICMS e IPI',
    campo: 'Percentual',
    unidade: '%',
  },
  {
    valor: 4,
    nome: 'R$/kg sobre o peso líquido + acessórios',
    campo: 'Valor do kg',
    unidade: 'R$/kg',
  },
  {
    valor: 5,
    nome: 'R$/kg sobre o peso líquido + multiplicador dos acessórios',
    campo: 'Valor do kg',
    unidade: 'R$/kg',
  },
  {
    valor: 6,
    nome: '% sobre os custos (peso líquido) + ICMS e IPI',
    campo: 'Percentual',
    unidade: '%',
  },
  {
    valor: 8,
    nome: 'Matéria-prima + anodização/pintura + lucro',
    campo: 'Lucro',
    unidade: '%',
  },
  {
    valor: 9,
    nome: 'Matéria-prima + anod./pint. + mão de obra + ICMS e IPI + lucro',
    campo: 'Lucro',
    unidade: '%',
  },
  {
    valor: 0,
    nome: 'Matéria-prima + anod./pint. + mão de obra + lucro',
    campo: 'Lucro',
    unidade: '%',
  },
];

export interface ConfigPreco {
  metodo: MetodoPreco;
  valor: number;
  valorAcessorios: number;
  arredondarAcessorios: boolean;
  arredondarValor: boolean;
}

export interface PrecoItem {
  itemId: number;
  numero: number;
  tipo: string | null;
  esquadria: string;
  descricao: string;
  quantidade: number;
  largura: number;
  altura: number;
  custo: number;
  valorVenda: number;
  valorUnitario: number;
}

export interface ResultadoPreco {
  config: ConfigPreco;
  descricao: string;
  fatores: { perda: number; perdaBeneficiado: number; acessorios: number };
  itens: PrecoItem[];
  resumo: {
    valorVenda: number;
    aluminio: number;
    beneficiamento: number;
    acessorios: number;
    acessorioExtra: number;
    vidros: number;
    porMetro: number;
    maoObraFabricacao: number;
    maoObraInstalacao: number;
    ipi: number;
    icms: number;
    lucro: number;
    percentualLucro: number;
    pesoLiquido: number;
    pesoBruto: number;
    m2: number;
    precoKg: number;
    valorM2: number;
    pesoM2Liquido: number;
    pesoM2Bruto: number;
  };
}
export interface ResultadoObra {
  obra: { id: number; numero: string; nome: string; cliente: string | null };
  itens: ResultadoItem[];
  listaCorte: (Corte & { itens: string[] })[];
  vidros: (PecaVidro & { itens: string[] })[];
  acessorios: (ItemAcessorio & { itens: string[] })[];
  pesos: Pesos;
  valores: Valores;
  aproveitamento: Aproveitamento;
  totalErros: number;
  avisos: string[];
}

@Injectable({ providedIn: 'root' })
export class ObrasApi {
  private readonly http = inject(HttpClient);

  listar(busca?: string): Observable<ResumoObra[]> {
    let params = new HttpParams();
    if (busca?.trim()) params = params.set('busca', busca.trim());
    return this.http.get<ResumoObra[]>(apiUrl('obras'), { params });
  }

  buscar(id: number): Observable<Obra> {
    return this.http.get<Obra>(apiUrl('obras', id));
  }

  /** Sem numero, a API usa o proximo NNNN/AA. */
  criar(dados: Partial<DadosObra> & { nome: string }): Observable<Obra> {
    return this.http.post<Obra>(apiUrl('obras'), dados);
  }

  atualizar(id: number, dados: Partial<Omit<DadosObra, 'numero'>>): Observable<Obra> {
    return this.http.patch<Obra>(apiUrl('obras', id), dados);
  }

  duplicar(id: number, numero?: string, nome?: string): Observable<Obra> {
    return this.http.post<Obra>(apiUrl('obras', id, 'duplicar'), { numero, nome });
  }

  /** Data em AAAA-MM-DD: dia do envio ou da resposta do cliente. */
  mudarSituacao(id: number, situacao: Situacao, data: string): Observable<SituacaoObra> {
    return this.http.put<SituacaoObra>(apiUrl('obras', id, 'situacao'), { situacao, data });
  }

  remover(id: number): Observable<void> {
    return this.http.delete<void>(apiUrl('obras', id));
  }

  criarItem(obraId: number, dados: Partial<DadosItem>): Observable<ItemObra> {
    return this.http.post<ItemObra>(apiUrl('obras', obraId, 'itens'), dados);
  }

  atualizarItem(obraId: number, itemId: number, dados: Partial<DadosItem>): Observable<ItemObra> {
    return this.http.patch<ItemObra>(apiUrl('obras', obraId, 'itens', itemId), dados);
  }

  removerItem(obraId: number, itemId: number): Observable<void> {
    return this.http.delete<void>(apiUrl('obras', obraId, 'itens', itemId));
  }

  /** Composicao de todos os itens (relatorio de composicao da obra). */
  composicaoObra(
    obraId: number,
  ): Observable<(ComponenteItem & { item: { id: number; numero: number } })[]> {
    return this.http.get<(ComponenteItem & { item: { id: number; numero: number } })[]>(
      apiUrl('obras', obraId, 'composicao'),
    );
  }

  composicao(obraId: number, itemId: number): Observable<ComponenteItem[]> {
    return this.http.get<ComponenteItem[]>(apiUrl('obras', obraId, 'itens', itemId, 'composicao'));
  }

  alterarComposicao(
    obraId: number,
    itemId: number,
    componentes: DadosComponenteItem[],
  ): Observable<ComponenteItem[]> {
    return this.http.put<ComponenteItem[]>(apiUrl('obras', obraId, 'itens', itemId, 'composicao'), {
      componentes,
    });
  }

  /** Descarta os ajustes e copia de novo a composicao do modelo. */
  recompor(obraId: number, itemId: number): Observable<ComponenteItem[]> {
    return this.http.post<ComponenteItem[]>(
      apiUrl('obras', obraId, 'itens', itemId, 'recompor'),
      {},
    );
  }

  /** `barrasEspeciais`: peso minimo (kg) para simular comprimentos especiais de barra. */
  calculo(id: number, contramarco = true, barrasEspeciais = 0): Observable<ResultadoObra> {
    let params = new HttpParams().set('contramarco', String(contramarco));
    if (barrasEspeciais > 0) params = params.set('barrasEspeciais', barrasEspeciais);
    return this.http.get<ResultadoObra>(apiUrl('obras', id, 'calculo'), { params });
  }

  /** Preco com a ultima formacao guardada na obra (400 se ainda nao houver). */
  preco(id: number, contramarco = true): Observable<ResultadoPreco> {
    const params = new HttpParams().set('contramarco', String(contramarco));
    return this.http.get<ResultadoPreco>(apiUrl('obras', id, 'preco'), { params });
  }

  /** Forma o preco e guarda a escolha na obra. */
  formarPreco(id: number, config: ConfigPreco, contramarco = true): Observable<ResultadoPreco> {
    const params = new HttpParams().set('contramarco', String(contramarco));
    return this.http.post<ResultadoPreco>(apiUrl('obras', id, 'preco'), config, { params });
  }
}
