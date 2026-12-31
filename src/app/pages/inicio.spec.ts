import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CHAVE_ULTIMAS, UltimasObras } from '../core/ultimas-obras';
import { Inicio } from './inicio';

describe('Inicio', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [Inicio], providers: [provideRouter([])] });
  });

  it('mostra as cinco últimas obras abertas, sem repetir, da mais recente à mais antiga', () => {
    const ultimas = TestBed.inject(UltimasObras);
    for (const id of [1, 2, 3, 4, 5, 6, 2]) {
      ultimas.registrar({ id, nome: `Obra ${id}`, cliente: id === 2 ? null : 'Ana' });
    }
    ultimas.esquecer(5);
    const fixture = TestBed.createComponent(Inicio);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const linhas = Array.from(el.querySelectorAll('tbody tr'));
    expect(linhas.map((l) => l.querySelector('a')?.textContent?.trim())).toEqual([
      'Obra 2',
      'Obra 6',
      'Obra 4',
      'Obra 3',
      'Obra 1',
    ]);
    expect(linhas[0].textContent).toContain('Hoje, ');
    expect(el.querySelector('a[href="/dashboard"]')).not.toBeNull();
    expect(el.querySelectorAll('.atalho:not([title])')).toHaveLength(0);
  });

  it('abre mesmo com o histórico do navegador estragado', () => {
    localStorage.setItem(CHAVE_ULTIMAS, '{quebrado');
    const fixture = TestBed.createComponent(Inicio);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('aparecem aqui');
  });
});
