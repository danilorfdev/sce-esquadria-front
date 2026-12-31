import { Injectable, inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { AuthService } from './auth';
import { ConfirmacaoService } from './confirmacao';

/** Tela que edita um registro. A rota dela leva canDeactivate: [alteracoesGuard]. */
export interface TelaComAlteracoes {
  temAlteracoes(): boolean;
}

/**
 * Compara o que esta na tela com o que foi carregado ou salvo por ultimo. Desfazer a mao uma
 * alteracao deixa a tela limpa de novo, e campo vazio vale o mesmo que nulo.
 *
 *   private readonly rascunho = new Rascunho(() => this.form.getRawValue());
 *   this.rascunho.marcarSalvo(); // depois de carregar e depois de salvar
 */
export class Rascunho {
  private salvo: string;

  constructor(private readonly ler: () => unknown) {
    this.salvo = this.foto();
  }

  marcarSalvo(): void {
    this.salvo = this.foto();
  }

  mudou(): boolean {
    return this.foto() !== this.salvo;
  }

  private foto(): string {
    return JSON.stringify(this.ler(), (_, v: unknown) => (v === '' ? null : v)) ?? '';
  }
}

export function temAlteracoes(tela: unknown): boolean {
  return (tela as Partial<TelaComAlteracoes> | null)?.temAlteracoes?.() ?? false;
}

@Injectable({ providedIn: 'root' })
export class AlteracoesService {
  private readonly confirmacao = inject(ConfirmacaoService);

  /** Libera na hora a tela sem alteracoes; com alteracoes, pergunta antes. */
  podeSair(tela: unknown): boolean | Promise<boolean> {
    if (!temAlteracoes(tela)) return true;
    return this.confirmacao.perguntar({
      titulo: 'Alterações não salvas',
      texto:
        'Você tem alterações que ainda não foram salvas nesta tela. Se sair agora, elas serão perdidas.',
      confirmar: 'Sair sem salvar',
      dicaConfirmar: 'Descartar as alterações e mudar de página',
      cancelar: 'Continuar editando',
      dicaCancelar: 'Ficar nesta tela e manter o que foi digitado',
    });
  }
}

/** Sem sessao (saiu ou o token expirou) nao ha o que salvar: a troca para o login passa direto. */
export const alteracoesGuard: CanDeactivateFn<unknown> = (tela) =>
  !inject(AuthService).logado() || inject(AlteracoesService).podeSair(tela);
