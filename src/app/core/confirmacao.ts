import { Injectable, signal } from '@angular/core';

export interface Pergunta {
  titulo: string;
  texto: string;
  /** Botao que segue com a acao. */
  confirmar: string;
  dicaConfirmar: string;
  /** Botao que desiste. Recebe o foco; Esc e o X fazem o mesmo. */
  cancelar: string;
  dicaCancelar: string;
}

/** Pergunta em modal, no lugar do confirm() do navegador. Quem desenha e o app.html, com <src-modal>. */
@Injectable({ providedIn: 'root' })
export class ConfirmacaoService {
  readonly pergunta = signal<Pergunta | null>(null);
  private resolver?: (confirmou: boolean) => void;

  /** Abre o modal e espera a resposta: true = confirmou. */
  perguntar(pergunta: Pergunta): Promise<boolean> {
    this.responder(false);
    this.pergunta.set(pergunta);
    return new Promise((resolve) => (this.resolver = resolve));
  }

  responder(confirmou: boolean): void {
    this.pergunta.set(null);
    this.resolver?.(confirmou);
    this.resolver = undefined;
  }
}
