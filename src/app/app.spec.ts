import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { version } from '../../package.json';
import { App, CHAVE_MENU } from './app';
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
    // Hoje todo item do menu tem rota: o teste acrescenta um sem rota.
    fixture.componentInstance['menu'][0].itens.push({ rotulo: 'Tela futura', icone: 'bi-box' });
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const futura = Array.from(el.querySelectorAll<HTMLElement>('button.app-nav-item')).find((b) =>
      b.textContent?.includes('Tela futura'),
    );
    futura?.click();
    await fixture.whenStable();
    expect(el.querySelector('.toast')?.textContent).toContain('Tela futura: página em criação.');
  });

  it('recolhe o menu, mantém o tooltip dos itens e lembra a escolha', async () => {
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
    expect(el.querySelector('.recolhido')).toBeNull();
    el.querySelector<HTMLButtonElement>('[data-teste="recolher"]')!.click();
    await fixture.whenStable();
    expect(el.querySelector('.recolhido')).not.toBeNull();
    expect(el.querySelector('.app-nav-item[title="Clientes"]')).not.toBeNull();
    expect(localStorage.getItem(CHAVE_MENU)).toBe('1');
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
    expect(el.querySelector('.app-nav')?.textContent).not.toContain('Estoque');
    expect(el.querySelector('[data-teste="usuario"]')?.textContent).toContain('Maria');
    expect(el.querySelector('[data-teste="email"]')?.textContent).toBe('maria@teste.local');
    expect(el.querySelector('.app-config a')?.getAttribute('href')).toBe('/conta/perfil');
    expect(el.querySelector('.app-config button')?.textContent).toContain('Sair');
    expect(el.querySelector('[data-teste="versao"]')?.textContent).toBe(`v${version}`);
  });
});
