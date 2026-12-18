import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from './api';

/** Parametros gerais do sistema (CADPARAM/CADTAXA do SCE antigo): uma linha so. */
export interface Parametros {
  valorKgSolido: number;
  valorKgTubular: number;
  valorKgVentilado: number;
  ipiCompraSolido: number;
  ipiCompraTubular: number;
  ipiVenda: number;
  icmsVenda: number;
  acrescimoPeso: number;
  descontoSerra4545: number;
  descontoSerra4590: number;
  descontoSerra9090: number;
  descontoSerraOutros: number;
  /** mm perdidos em cada barra (engate da anodizacao/pintura). */
  descontoBarra: number;
  /** K = por kg de aluminio, H = por hora. */
  maoObraPor: 'K' | 'H';
  /** L = sobre o peso liquido, B = sobre o bruto. */
  maoObraSobre: 'L' | 'B';
  valorHora: number;
  valorSucataKg: number;
  otimizacaoDe: number;
  otimizacaoAte: number;
  otimizacaoIntervalo: number;
  taxaTransporte: number;
  taxaFinanceira: number;
  taxaOutros: number;
  empresaNome: string | null;
  empresaCnpj: string | null;
  empresaEndereco: string | null;
  empresaTelefone: string | null;
  empresaEmail: string | null;
  /** Texto padrao no rodape da planilha de orcamento. */
  observacoesOrcamento: string | null;
  atualizadoEm?: string;
}

@Injectable({ providedIn: 'root' })
export class ParametrosApi {
  private readonly http = inject(HttpClient);

  obter(): Observable<Parametros> {
    return this.http.get<Parametros>(apiUrl('parametros'));
  }

  atualizar(dados: Partial<Parametros>): Observable<Parametros> {
    return this.http.patch<Parametros>(apiUrl('parametros'), dados);
  }
}
