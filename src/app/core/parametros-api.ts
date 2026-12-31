import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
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
  /** Nome fantasia. */
  empresaNome: string | null;
  empresaRazaoSocial: string | null;
  empresaInscricaoEstadual: string | null;
  empresaSite: string | null;
  empresaCnpj: string | null;
  /** Endereco antigo, em uma linha so. Vale enquanto os campos separados estao vazios. */
  empresaEndereco: string | null;
  empresaCep: string | null;
  empresaRua: string | null;
  empresaNumero: string | null;
  empresaComplemento: string | null;
  empresaBairro: string | null;
  empresaCidade: string | null;
  empresaUf: string | null;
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

  /** Logo dos relatorios, em data URL. */
  logo(): Observable<string | null> {
    return this.http
      .get<{ logo: string | null }>(apiUrl('parametros', 'logo'))
      .pipe(map((r) => r.logo));
  }

  enviarLogo(arquivo: File): Observable<string> {
    const corpo = new FormData();
    corpo.append('arquivo', arquivo);
    return this.http
      .put<{ logo: string }>(apiUrl('parametros', 'logo'), corpo)
      .pipe(map((r) => r.logo));
  }

  removerLogo(): Observable<void> {
    return this.http.delete<void>(apiUrl('parametros', 'logo'));
  }

  atualizar(dados: Partial<Parametros>): Observable<Parametros> {
    return this.http.patch<Parametros>(apiUrl('parametros'), dados);
  }
}
