import { Injectable, signal } from '@angular/core';

export interface ObraAberta {
  id: number;
  nome: string;
  cliente: string;
  /** Momento da abertura, em ISO. */
  em: string;
}

export const CHAVE_ULTIMAS = 'sce.obras.ultimas';
/** Guarda mais do que o Inicio mostra, para sobrar quando uma obra e excluida. */
const LIMITE = 10;

function ler(): ObraAberta[] {
  try {
    const lista = JSON.parse(localStorage.getItem(CHAVE_ULTIMAS) ?? '[]') as ObraAberta[];
    return Array.isArray(lista) ? lista.filter((o) => o?.id && o.nome && o.em) : [];
  } catch {
    return [];
  }
}

/** Obras abertas neste navegador (cadastro, calculo ou relatorios), da mais recente a mais antiga. */
@Injectable({ providedIn: 'root' })
export class UltimasObras {
  private readonly guardadas = signal<ObraAberta[]>(ler());
  readonly lista = this.guardadas.asReadonly();

  registrar(obra: { id: number; nome: string; cliente: string | null | undefined }): void {
    const { id, nome, cliente } = obra;
    this.gravar([
      { id, nome, cliente: cliente ?? '', em: new Date().toISOString() },
      ...ler().filter((o) => o.id !== id),
    ]);
  }

  /** Obra excluida. */
  esquecer(id: number): void {
    this.gravar(ler().filter((o) => o.id !== id));
  }

  private gravar(lista: ObraAberta[]): void {
    const nova = lista.slice(0, LIMITE);
    this.guardadas.set(nova);
    localStorage.setItem(CHAVE_ULTIMAS, JSON.stringify(nova));
  }
}
