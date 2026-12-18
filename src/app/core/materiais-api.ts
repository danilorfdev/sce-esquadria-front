import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from './api';

/** 01 perfil, 02 acessorio, 03 vidro/chapa (src/materiais/grupos.ts no backend). */
export type GrupoMaterial = '01' | '02' | '03';

export const GRUPOS: { valor: GrupoMaterial; nome: string; icone: string }[] = [
  { valor: '01', nome: 'Perfil', icone: 'bi-rulers' },
  { valor: '02', nome: 'Acessório', icone: 'bi-nut' },
  { valor: '03', nome: 'Vidro/chapa', icone: 'bi-window' },
];

export const NOME_GRUPO: Record<GrupoMaterial, string> = {
  '01': 'Perfil',
  '02': 'Acessório',
  '03': 'Vidro/chapa',
};

/** S solido, T tubular, V ventilado, P vendido por metro. */
export type TipoSecao = 'S' | 'T' | 'V' | 'P';

export const TIPOS_SECAO: { valor: TipoSecao; nome: string }[] = [
  { valor: 'S', nome: 'Sólido' },
  { valor: 'T', nome: 'Tubular' },
  { valor: 'V', nome: 'Ventilado' },
  { valor: 'P', nome: 'Vendido por metro' },
];

/** Fabricantes da tabela de equivalencia do SCE antigo. Aceita outros. */
export const FABRICANTES = ['BELMETAL', 'ALCOA', 'ALCAN', 'CBA', 'HYDRO'];

export interface DadosPerfil {
  comprimentoBarraMm: number;
  pesoMetroKg: number;
  tipoSecao: TipoSecao;
  beneficiavel: boolean;
  valorAnodizado: number;
  valorPintado: number;
  valorMetro: number;
}

export interface DadosAcessorio {
  embalagem: string | null;
  qtdEmbalagem: number;
  medidaEmMm: boolean;
}

export interface DadosChapa {
  larguraMm: number;
  alturaMm: number;
  espessuraMm: number;
  valorM2: number;
  arredondamentoCm: number;
  rotaciona: boolean;
}

export interface DadosFornecedorMaterial {
  fornecedorId: number;
  codigoNoFornecedor: string | null;
}

export interface DadosEquivalencia {
  fabricante: string;
  codigo: string;
  pesoMetroKg: number | null;
}

/** Corpo de POST /api/materiais. Vai so o detalhe do grupo escolhido. */
export interface DadosMaterial {
  grupo: GrupoMaterial;
  codigo: string;
  descricao: string;
  unidade: string | null;
  valorNatural: number;
  ipiPercentual: number;
  ativo: boolean;
  observacoes: string | null;
  perfil?: DadosPerfil;
  acessorio?: DadosAcessorio;
  chapa?: DadosChapa;
  /** Em ordem de prioridade: o primeiro e o principal. */
  fornecedores: DadosFornecedorMaterial[];
  equivalencias: DadosEquivalencia[];
}

/** PATCH: grupo e codigo nao mudam depois de criados. */
export type AlteracaoMaterial = Partial<Omit<DadosMaterial, 'grupo' | 'codigo'>>;

export interface Material {
  id: number;
  grupo: GrupoMaterial;
  codigo: string;
  descricao: string;
  /** Chave no SCE antigo, quando veio da importacao (npm run importar:sce no backend). */
  codigoAntigo: string | null;
  unidade: string | null;
  valorNatural: number;
  ipiPercentual: number;
  ativo: boolean;
  observacoes: string | null;
  perfil: (DadosPerfil & { id: number }) | null;
  acessorio: (DadosAcessorio & { id: number }) | null;
  chapa: (DadosChapa & { id: number }) | null;
  /** So no GET /materiais/:id. */
  fornecedores?: (DadosFornecedorMaterial & {
    id: number;
    prioridade: number;
    fornecedor: { id: number; nome: string };
  })[];
  equivalencias?: (DadosEquivalencia & { id: number })[];
  criadoEm: string;
  atualizadoEm: string;
}

export interface FiltroMateriais {
  grupo?: GrupoMaterial | '';
  busca?: string;
  ativos?: boolean;
  /** Maximo de linhas (a API aceita ate 500). */
  limite?: number;
}

@Injectable({ providedIn: 'root' })
export class MateriaisApi {
  private readonly http = inject(HttpClient);

  /** Em ordem de grupo e codigo. */
  listar(filtro: FiltroMateriais = {}): Observable<Material[]> {
    let params = new HttpParams();
    if (filtro.grupo) params = params.set('grupo', filtro.grupo);
    if (filtro.busca?.trim()) params = params.set('busca', filtro.busca.trim());
    if (filtro.ativos) params = params.set('ativos', 'true');
    if (filtro.limite) params = params.set('limite', filtro.limite);
    return this.http.get<Material[]>(apiUrl('materiais'), { params });
  }

  buscar(id: number): Observable<Material> {
    return this.http.get<Material>(apiUrl('materiais', id));
  }

  criar(dados: DadosMaterial): Observable<Material> {
    return this.http.post<Material>(apiUrl('materiais'), dados);
  }

  atualizar(id: number, dados: AlteracaoMaterial): Observable<Material> {
    return this.http.patch<Material>(apiUrl('materiais', id), dados);
  }

  remover(id: number): Observable<void> {
    return this.http.delete<void>(apiUrl('materiais', id));
  }
}
