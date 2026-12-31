import { Injectable, computed, inject, signal } from '@angular/core';
import { ActivatedRouteSnapshot, GuardsCheckEnd, NavigationEnd, Router } from '@angular/router';

/** Um nivel da trilha, declarado em data.trilha na rota (app.routes.ts). */
export interface Migalha {
  rotulo: string;
  /** Endereco do nivel. Aceita os parametros da rota: '/obras/:id'. O ultimo nivel nao vira link. */
  rota?: string;
  /** Nivel com o nome do registro: a tela informa com nomear(). Ate la, aparece o rotulo. */
  nome?: string;
}

interface RotaAtual {
  trilha: Migalha[];
  params: Record<string, string>;
}

const semBusca = (url: string): string => url.split(/[?#]/)[0];

/** Trilha (migalha de pao) da tela aberta. Quem desenha e o <src-trilha>, na barra do topo. */
@Injectable({ providedIn: 'root' })
export class TrilhaService {
  private readonly router = inject(Router);
  private readonly rota = signal<RotaAtual>({ trilha: [], params: {} });
  private readonly nomes = signal<Record<string, string>>({});

  readonly itens = computed(() => {
    const { trilha, params } = this.rota();
    return trilha.map((m) => ({
      rotulo: (m.nome && this.nomes()[m.nome]) || m.rotulo,
      rota: m.rota?.replace(/:(\w+)/g, (_, p: string) => params[p] ?? '') ?? null,
    }));
  });

  constructor() {
    this.router.events.subscribe((evento) => {
      // Aqui a troca de tela ja foi liberada e a nova ainda nao foi criada: hora de esquecer os nomes.
      if (evento instanceof GuardsCheckEnd && evento.shouldActivate) {
        if (semBusca(evento.urlAfterRedirects) !== semBusca(this.router.url)) this.nomes.set({});
      }
      if (evento instanceof NavigationEnd) {
        let atual: ActivatedRouteSnapshot = this.router.routerState.snapshot.root;
        while (atual.firstChild) atual = atual.firstChild;
        this.rota.set({
          trilha: (atual.data['trilha'] as Migalha[] | undefined) ?? [],
          params: atual.params as Record<string, string>,
        });
      }
    });
  }

  /** Troca o rotulo generico pelo nome do registro, ex.: nomear('obra', '0001/26'). */
  nomear(chave: string, nome: string): void {
    this.nomes.update((n) => ({ ...n, [chave]: nome }));
  }
}
