import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from './api';
import { GrupoMaterial, Material } from './materiais-api';

/** Classes de linha do modelo (src/esquadrias/classes.ts no backend), na ordem da tela do SCE antigo. */
export type ClasseComponente = 'CM' | 'AL' | 'AM' | 'AI' | 'CH';

export const CLASSES: {
  valor: ClasseComponente;
  nome: string;
  grupos: GrupoMaterial[];
  icone: string;
}[] = [
  {
    valor: 'CM',
    nome: 'Contra marco e acessórios',
    grupos: ['01', '02'],
    icone: 'bi-bounding-box',
  },
  { valor: 'AL', nome: 'Alumínio', grupos: ['01'], icone: 'bi-rulers' },
  { valor: 'AM', nome: 'Ac. de montagem', grupos: ['02'], icone: 'bi-nut' },
  { valor: 'AI', nome: 'Ac. de instalação', grupos: ['02'], icone: 'bi-tools' },
  { valor: 'CH', nome: 'Vidro / ACM', grupos: ['03'], icone: 'bi-window' },
];

export const USOS = [
  'L',
  'H',
  'A',
  'B',
  'C',
  'D',
  'E',
  'F',
  'G',
  'I',
  'J',
  'X',
  'Y',
  'Z',
  'M',
  'N',
];
export const ANGULOS = ['45/45', '90/90', '45/90', '90/45'];

const VALIDOS = new Set(' ()1234567890.+-*/ABCDEFGIJXYZHLMNOPQR<>#='.split(''));

/** Mesma checagem do backend e do SCE antigo. null = aceita. */
export function erroNaExpressao(texto: string | null | undefined): string | null {
  if (!texto) return null;
  if ([...texto].some((c) => !VALIDOS.has(c))) return 'operador/variável inválido(s)';
  const abre = [...texto].filter((c) => c === '(').length;
  const fecha = [...texto].filter((c) => c === ')').length;
  return abre === fecha ? null : 'erro na abertura e fechamento de parênteses';
}

/** Linha como a API grava e devolve. */
export interface DadosComponente {
  classe: ClasseComponente;
  materialId: number | null;
  /** So em linha importada cujo material nao existe mais. */
  materialCodigoAntigo: string | null;
  quantidade: string | null;
  uso: string | null;
  formula: string | null;
  uso2: string | null;
  formula2: string | null;
  angulo: string | null;
  posicao: string | null;
  condicao: string | null;
  observacao: string | null;
}

export interface Componente extends DadosComponente {
  id: number;
  ordem: number;
  material: Material | null;
}

export interface DadosEsquadria {
  codigo: string;
  descricao: string;
  serie: string;
  elevacao: string | null;
  o: string | null;
  p: string | null;
  q: string | null;
  r: string | null;
  larguraMin: number | null;
  larguraMax: number | null;
  alturaMin: number | null;
  alturaMax: number | null;
  ipiPercentual: number;
  ativo: boolean;
  observacoes: string | null;
  /** Todas as linhas; a ordem dentro de cada classe segue a da lista. */
  componentes: DadosComponente[];
}

export interface Esquadria extends Omit<DadosEsquadria, 'componentes'> {
  id: number;
  componentes: Componente[];
  criadoEm: string;
  atualizadoEm: string;
}

export type ResumoEsquadria = Omit<Esquadria, 'componentes'> & { totalComponentes: number };

@Injectable({ providedIn: 'root' })
export class EsquadriasApi {
  private readonly http = inject(HttpClient);

  listar(filtro: { busca?: string; serie?: string } = {}): Observable<ResumoEsquadria[]> {
    let params = new HttpParams();
    if (filtro.busca?.trim()) params = params.set('busca', filtro.busca.trim());
    if (filtro.serie) params = params.set('serie', filtro.serie);
    return this.http.get<ResumoEsquadria[]>(apiUrl('esquadrias'), { params });
  }

  series(): Observable<string[]> {
    return this.http.get<string[]>(apiUrl('esquadrias', 'series'));
  }

  buscar(id: number): Observable<Esquadria> {
    return this.http.get<Esquadria>(apiUrl('esquadrias', id));
  }

  criar(dados: DadosEsquadria): Observable<Esquadria> {
    return this.http.post<Esquadria>(apiUrl('esquadrias'), dados);
  }

  /** `componentes`, quando vai, substitui todas as linhas. O codigo nao muda. */
  atualizar(id: number, dados: Partial<Omit<DadosEsquadria, 'codigo'>>): Observable<Esquadria> {
    return this.http.patch<Esquadria>(apiUrl('esquadrias', id), dados);
  }

  duplicar(id: number, codigo: string, descricao?: string): Observable<Esquadria> {
    return this.http.post<Esquadria>(apiUrl('esquadrias', id, 'duplicar'), { codigo, descricao });
  }

  remover(id: number): Observable<void> {
    return this.http.delete<void>(apiUrl('esquadrias', id));
  }
}
