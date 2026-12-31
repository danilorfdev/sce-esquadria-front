import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from './api';
import { Cliente, DadosCliente } from './clientes-api';

export type CategoriaFornecedor = 'perfis' | 'vidros' | 'ferragens' | 'acessorios' | 'servicos';

/** O que o fornecedor vende (src/fornecedores/categorias.ts no backend). */
export const CATEGORIAS_FORNECEDOR: { valor: CategoriaFornecedor; nome: string }[] = [
  { valor: 'perfis', nome: 'Perfis de alumínio' },
  { valor: 'vidros', nome: 'Vidros' },
  { valor: 'ferragens', nome: 'Ferragens' },
  { valor: 'acessorios', nome: 'Acessórios' },
  { valor: 'servicos', nome: 'Serviços' },
];

/** Corpo de POST /api/fornecedores. */
export interface DadosFornecedor extends DadosCliente {
  fornece: CategoriaFornecedor[];
  contato: string | null;
  /** Texto livre, ex.: "30 e 60 dias". */
  pagamento: string | null;
  prazoEntregaDias: number | null;
}

export interface Fornecedor extends Cliente, Omit<DadosFornecedor, 'fornece'> {
  /** Nulo nos cadastros de antes deste campo. */
  fornece: CategoriaFornecedor[] | null;
}

@Injectable({ providedIn: 'root' })
export class FornecedoresApi {
  private readonly http = inject(HttpClient);

  /** Em ordem de nome. */
  listar(): Observable<Fornecedor[]> {
    return this.http.get<Fornecedor[]>(apiUrl('fornecedores'));
  }

  buscar(id: number): Observable<Fornecedor> {
    return this.http.get<Fornecedor>(apiUrl('fornecedores', id));
  }

  criar(dados: DadosFornecedor): Observable<Fornecedor> {
    return this.http.post<Fornecedor>(apiUrl('fornecedores'), dados);
  }

  atualizar(id: number, dados: Partial<DadosFornecedor>): Observable<Fornecedor> {
    return this.http.patch<Fornecedor>(apiUrl('fornecedores', id), dados);
  }

  remover(id: number): Observable<void> {
    return this.http.delete<void>(apiUrl('fornecedores', id));
  }
}
