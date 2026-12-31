import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Observable, catchError, map, tap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { apiUrl } from './api';

export interface UsuarioLogado {
  id: number;
  nome: string;
  email: string;
}

export interface Perfil extends UsuarioLogado {
  /** So os digitos, com DDD. */
  telefone: string | null;
}

/** Corpo de PATCH auth/perfil. A senha atual so e exigida para trocar o e-mail. */
export interface DadosPerfil {
  nome: string;
  email: string;
  telefone: string | null;
  senhaAtual?: string;
}

/** Corpo de POST auth/cadastro. */
export interface DadosCadastro {
  nome: string;
  email: string;
  /** So os digitos, com DDD (10 ou 11). */
  telefone: string;
  senha: string;
  termosDeUso: boolean;
}

interface Sessao {
  accessToken: string;
  usuario: UsuarioLogado;
}

export const CHAVE_SESSAO = 'sce.sessao';

/** A sessao fica no localStorage com "Manter conectado" e no sessionStorage (so ate fechar a aba) sem ele. */
function lerSessao(): Sessao | null {
  try {
    const salvo = localStorage.getItem(CHAVE_SESSAO) ?? sessionStorage.getItem(CHAVE_SESSAO);
    const sessao = JSON.parse(salvo ?? 'null') as Sessao | null;
    return sessao?.accessToken && sessao.usuario ? sessao : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly sessao = signal<Sessao | null>(lerSessao());

  readonly usuario = computed(() => this.sessao()?.usuario ?? null);
  readonly token = computed(() => this.sessao()?.accessToken ?? null);
  readonly logado = computed(() => this.sessao() !== null);

  entrar(email: string, senha: string, manter = false): Observable<void> {
    return this.http
      .post<Sessao>(apiUrl('auth', 'login'), { email, senha })
      .pipe(map((resposta) => this.guardarSessao(resposta, manter)));
  }

  /** Cria a conta. A API ja devolve o token, entao o usuario sai daqui logado. */
  cadastrar(dados: DadosCadastro): Observable<void> {
    return this.http
      .post<Sessao>(apiUrl('auth', 'cadastro'), dados)
      .pipe(map((resposta) => this.guardarSessao(resposta, false)));
  }

  private guardarSessao({ accessToken, usuario }: Sessao, manter: boolean): void {
    const sessao: Sessao = { accessToken, usuario };
    localStorage.removeItem(CHAVE_SESSAO);
    sessionStorage.removeItem(CHAVE_SESSAO);
    (manter ? localStorage : sessionStorage).setItem(CHAVE_SESSAO, JSON.stringify(sessao));
    this.sessao.set(sessao);
  }

  /** Pede o e-mail com o link de redefinicao. A API responde igual quando o e-mail nao existe. */
  esqueciSenha(email: string): Observable<string> {
    return this.http
      .post<{ mensagem: string }>(apiUrl('auth', 'esqueci-senha'), { email })
      .pipe(map((r) => r.mensagem));
  }

  /** Troca a senha com o token do link recebido por e-mail. */
  redefinirSenha(token: string, senha: string): Observable<string> {
    return this.http
      .post<{ mensagem: string }>(apiUrl('auth', 'redefinir-senha'), { token, senha })
      .pipe(map((r) => r.mensagem));
  }

  perfil(): Observable<Perfil> {
    return this.http.get<Perfil>(apiUrl('auth', 'perfil'));
  }

  /** Altera o proprio perfil e atualiza o nome mostrado no menu. */
  alterarPerfil(dados: DadosPerfil): Observable<Perfil> {
    return this.http
      .patch<Perfil>(apiUrl('auth', 'perfil'), dados)
      .pipe(tap(({ id, nome, email }) => this.atualizarUsuario({ id, nome, email })));
  }

  trocarSenha(senhaAtual: string, novaSenha: string): Observable<string> {
    return this.http
      .post<{ mensagem: string }>(apiUrl('auth', 'trocar-senha'), { senhaAtual, novaSenha })
      .pipe(map((r) => r.mensagem));
  }

  private atualizarUsuario(usuario: UsuarioLogado): void {
    const atual = this.sessao();
    if (!atual) return;
    const manter = localStorage.getItem(CHAVE_SESSAO) !== null;
    this.guardarSessao({ ...atual, usuario }, manter);
  }

  sair(): void {
    localStorage.removeItem(CHAVE_SESSAO);
    sessionStorage.removeItem(CHAVE_SESSAO);
    this.sessao.set(null);
    void this.router.navigate(['/login']);
  }
}

/** Rotas protegidas: sem sessao, manda para o login. */
export const authGuard: CanActivateFn = () =>
  inject(AuthService).logado() || inject(Router).createUrlTree(['/login']);

/** Envia o token nas chamadas da API e encerra a sessao quando ela responde 401. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiUrl)) return next(req);

  const auth = inject(AuthService);
  const token = auth.token();
  const pedido = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(pedido).pipe(
    catchError((erro: unknown) => {
      // 401 com token enviado = token expirado ou invalido. No login, 401 e so senha errada.
      if (erro instanceof HttpErrorResponse && erro.status === 401 && token) auth.sair();
      return throwError(() => erro);
    }),
  );
};
