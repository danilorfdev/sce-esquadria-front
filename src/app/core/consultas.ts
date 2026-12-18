import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

/** Endereco no formato dos campos do cadastro. Texto vazio = o servico nao informou. */
export interface EnderecoConsulta {
  cep: string;
  cidade: string;
  codigoIbge: string;
  uf: string;
  endereco: string;
  numero: string;
  complemento: string;
  bairro: string;
}

export interface EmpresaConsulta extends EnderecoConsulta {
  nome: string;
  razaoSocial: string;
  fone: string;
  email: string;
}

interface RespostaViaCep {
  erro?: boolean | string;
  logradouro?: string;
  complemento?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
  ibge?: string;
}

interface RespostaBrasilApiCnpj {
  razao_social?: string | null;
  nome_fantasia?: string | null;
  cep?: string | null;
  uf?: string | null;
  municipio?: string | null;
  codigo_municipio_ibge?: number | null;
  descricao_tipo_de_logradouro?: string | null;
  logradouro?: string | null;
  numero?: string | null;
  complemento?: string | null;
  bairro?: string | null;
  ddd_telefone_1?: string | null;
  email?: string | null;
}

const texto = (valor: string | number | null | undefined): string => String(valor ?? '').trim();

/**
 * Consultas em servicos publicos, direto do navegador: CEP no ViaCEP e CNPJ na BrasilAPI.
 * Nao passam pela nossa API, entao o interceptor nao envia o token para eles.
 */
@Injectable({ providedIn: 'root' })
export class ConsultasApi {
  private readonly http = inject(HttpClient);

  /** `cep` so com os 8 digitos. Erro quando o CEP nao existe. */
  buscarCep(cep: string): Observable<EnderecoConsulta> {
    return this.http.get<RespostaViaCep>(`https://viacep.com.br/ws/${cep}/json/`).pipe(
      map((r) => {
        if (r.erro) throw new Error('CEP não encontrado.');
        return {
          cep,
          cidade: texto(r.localidade),
          codigoIbge: texto(r.ibge),
          uf: texto(r.uf),
          endereco: texto(r.logradouro),
          numero: '',
          complemento: texto(r.complemento),
          bairro: texto(r.bairro),
        };
      }),
    );
  }

  /** `cnpj` so com os 14 caracteres, sem pontuacao. */
  buscarCnpj(cnpj: string): Observable<EmpresaConsulta> {
    return this.http
      .get<RespostaBrasilApiCnpj>(`https://brasilapi.com.br/api/cnpj/v1/${cnpj}`)
      .pipe(
        map((r) => {
          const razaoSocial = texto(r.razao_social);
          return {
            razaoSocial,
            nome: texto(r.nome_fantasia) || razaoSocial,
            cep: texto(r.cep).replace(/\D/g, ''),
            cidade: texto(r.municipio),
            codigoIbge: texto(r.codigo_municipio_ibge),
            uf: texto(r.uf),
            endereco: [texto(r.descricao_tipo_de_logradouro), texto(r.logradouro)]
              .filter(Boolean)
              .join(' '),
            numero: texto(r.numero),
            complemento: texto(r.complemento),
            bairro: texto(r.bairro),
            fone: texto(r.ddd_telefone_1).replace(/\D/g, ''),
            email: texto(r.email).toLowerCase(),
          };
        }),
      );
  }
}
