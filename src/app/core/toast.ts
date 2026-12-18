import { Injectable, signal } from '@angular/core';

export interface Aviso {
  id: number;
  texto: string;
}

const DURACAO_MS = 3500;

/** Avisos rapidos no canto da tela. Quem desenha e o app.html. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private proximoId = 1;
  readonly avisos = signal<Aviso[]>([]);

  mostrar(texto: string): void {
    const id = this.proximoId++;
    this.avisos.update((lista) => [...lista, { id, texto }]);
    setTimeout(() => this.fechar(id), DURACAO_MS);
  }

  /** Para botoes e menus de telas que ainda nao existem. */
  emCriacao(pagina: string): void {
    this.mostrar(`${pagina}: página em criação.`);
  }

  fechar(id: number): void {
    this.avisos.update((lista) => lista.filter((aviso) => aviso.id !== id));
  }
}
