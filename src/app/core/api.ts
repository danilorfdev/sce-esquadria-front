import { HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../environments/environment';

/** Monta a URL de um recurso da API: apiUrl('cores', 3) => .../api/cores/3 */
export function apiUrl(...partes: (string | number)[]): string {
  return [environment.apiUrl, ...partes].join('/');
}

/** Texto de erro para mostrar na tela, a partir da resposta do NestJS. */
export function mensagemErro(erro: unknown): string {
  if (erro instanceof HttpErrorResponse) {
    if (erro.status === 0) return 'Não foi possível conectar à API.';
    const corpo = erro.error as { message?: string | string[] } | null;
    const msg = corpo?.message;
    if (Array.isArray(msg)) return msg.join('; ');
    if (msg) return msg;
    return `Erro ${erro.status} ao falar com a API.`;
  }
  return erro instanceof Error ? erro.message : String(erro);
}
