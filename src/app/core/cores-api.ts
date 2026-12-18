import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from './api';

export interface Cor {
  id: number;
  codigo: string;
  descricao: string;
  sigla: string | null;
  ativo: boolean;
  observacoes: string | null;
  /** Anodizacao/pintura: R$ por kg de perfil beneficiado nesta cor. */
  valorKg: number;
  /** Faixa usada nas formulas (variavel AN): 1 natural, 2 preto, 3 bronze 01, 4 branco, 5 bronze 02, 6 bronze 03. */
  faixa: number;
  criadoEm: string;
  atualizadoEm: string;
}

export type DadosCor = Pick<
  Cor,
  'codigo' | 'descricao' | 'sigla' | 'ativo' | 'observacoes' | 'valorKg' | 'faixa'
>;

/** Faixas de cor do SCE antigo (variavel AN das formulas). */
export const FAIXAS_COR = [
  { valor: 1, nome: 'Natural' },
  { valor: 2, nome: 'Preto' },
  { valor: 3, nome: 'Bronze 01' },
  { valor: 4, nome: 'Branco' },
  { valor: 5, nome: 'Bronze 02' },
  { valor: 6, nome: 'Bronze 03' },
];

@Injectable({ providedIn: 'root' })
export class CoresApi {
  private readonly http = inject(HttpClient);

  listar(): Observable<Cor[]> {
    return this.http.get<Cor[]>(apiUrl('cores'));
  }

  criar(dados: DadosCor): Observable<Cor> {
    return this.http.post<Cor>(apiUrl('cores'), dados);
  }

  atualizar(id: number, dados: Partial<DadosCor>): Observable<Cor> {
    return this.http.patch<Cor>(apiUrl('cores', id), dados);
  }

  remover(id: number): Observable<void> {
    return this.http.delete<void>(apiUrl('cores', id));
  }
}
