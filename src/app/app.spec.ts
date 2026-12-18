import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { App } from './app';
import { CHAVE_SESSAO } from './core/auth';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideServiceWorker('ngsw-worker.js', { enabled: false }),
      ],
    }).compileComponents();
  });

  it('sem sessão não mostra o menu', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('nav')).toBeNull();
  });

  it('menu de tela que ainda não existe avisa "página em criação"', async () => {
    localStorage.setItem(
      CHAVE_SESSAO,
      JSON.stringify({
        accessToken: 'token',
        usuario: { id: 1, nome: 'Maria', email: 'maria@teste.local' },
      }),
    );
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const estoque = Array.from(el.querySelectorAll<HTMLElement>('button.app-nav-item')).find((b) =>
      b.textContent?.includes('Estoque'),
    );
    estoque?.click();
    await fixture.whenStable();
    expect(el.querySelector('.toast')?.textContent).toContain('Estoque: página em criação.');
  });

  it('com sessão mostra a marca, os cadastros e o usuário', async () => {
    localStorage.setItem(
      CHAVE_SESSAO,
      JSON.stringify({
        accessToken: 'token',
        usuario: { id: 1, nome: 'Maria', email: 'maria@teste.local' },
      }),
    );
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.app-menu .app-marca')?.textContent).toContain('SCE Esquadrias');
    expect(el.querySelector('.app-nav')?.textContent).toContain('Cadastros');
    expect(el.querySelector('[data-teste="usuario"]')?.textContent).toContain('Maria');
  });
});
