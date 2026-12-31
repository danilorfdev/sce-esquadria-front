import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from './api';

export type Periodo = 3 | 6 | 12;

export interface MesDashboard {
  /** AAAA-MM */
  mes: string;
  orcado: number;
  aprovado: number;
}

export interface EsperandoResposta {
  id: number;
  numero: string;
  nome: string;
  cliente: string | null;
  valor: number;
  enviadoEm: string;
  dias: number;
}

/** Tudo contado pelo mes do envio: o aprovado e parte do orcado. */
export interface DadosDashboard {
  geradoEm: string;
  meses: number;
  totais: {
    orcado: number;
    aprovado: number;
    percentualAprovado: number | null;
    valorMedioAprovado: number | null;
  };
  porMes: MesDashboard[];
  esquadrias: { id: number; descricao: string; unidades: number }[];
  esperando: EsperandoResposta[];
  totalEsperando: number;
}

@Injectable({ providedIn: 'root' })
export class DashboardApi {
  private readonly http = inject(HttpClient);

  /** Completo: sem o limite das listas de esquadrias e de orcamentos sem resposta. */
  obter(meses: Periodo, completo = false): Observable<DadosDashboard> {
    return this.http.get<DadosDashboard>(apiUrl('dashboard'), {
      params: completo ? { meses, completo } : { meses },
    });
  }
}
