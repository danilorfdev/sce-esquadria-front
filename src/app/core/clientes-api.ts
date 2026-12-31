import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from './api';

/** Corpo de POST /api/clientes (src/clientes no backend). */
export interface DadosCliente {
  /** F = pessoa fisica (documento e CPF), J = juridica (documento e CNPJ). */
  pessoa: 'F' | 'J';
  /** CPF ou CNPJ sem pontuacao. */
  documento: string | null;
  nome: string;
  razaoSocial: string | null;
  /** AAAA-MM-DD */
  nascimento: string | null;
  /** So os 8 digitos. */
  cep: string | null;
  cidade: string | null;
  codigoIbge: string | null;
  uf: string | null;
  endereco: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  /** Telefones so com digitos, com DDD. */
  fone: string | null;
  celular: string | null;
  email: string | null;
  observacao: string | null;
}

/** O mesmo cadastro pode ser cliente e fornecedor (core/fornecedores-api.ts). */
export interface Cliente extends DadosCliente {
  id: number;
  cliente: boolean;
  fornecedor: boolean;
}

@Injectable({ providedIn: 'root' })
export class ClientesApi {
  private readonly http = inject(HttpClient);

  /** Em ordem de nome. */
  listar(): Observable<Cliente[]> {
    return this.http.get<Cliente[]>(apiUrl('clientes'));
  }

  buscar(id: number): Observable<Cliente> {
    return this.http.get<Cliente>(apiUrl('clientes', id));
  }

  criar(dados: DadosCliente): Observable<Cliente> {
    return this.http.post<Cliente>(apiUrl('clientes'), dados);
  }

  atualizar(id: number, dados: Partial<DadosCliente>): Observable<Cliente> {
    return this.http.patch<Cliente>(apiUrl('clientes', id), dados);
  }

  remover(id: number): Observable<void> {
    return this.http.delete<void>(apiUrl('clientes', id));
  }
}
