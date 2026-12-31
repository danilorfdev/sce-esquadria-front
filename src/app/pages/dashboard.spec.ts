import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DadosDashboard } from '../core/dashboard-api';
import { Dashboard, escala, linhasCsv } from './dashboard';

const URL = 'http://localhost:3000/api/dashboard';
const DADOS: DadosDashboard = {
  geradoEm: new Date().toISOString(),
  meses: 12,
  totais: {
    orcado: 3_670_000,
    aprovado: 1_900_000,
    percentualAprovado: 52,
    valorMedioAprovado: 61_200,
  },
  porMes: [
    { mes: '2026-11', orcado: 390_000, aprovado: 390_000 },
    { mes: '2026-12', orcado: 410_000, aprovado: 230_000 },
  ],
  esquadrias: [{ id: 1, descricao: 'Janela de correr', unidades: 148 }],
  esperando: [
    {
      id: 7,
      numero: '0007/26',
      nome: 'Cobertura Mirante',
      cliente: 'Helena',
      valor: 52_900,
      enviadoEm: '2026-12-02',
      dias: 28,
    },
  ],
  totalEsperando: 1,
};

function abrir() {
  TestBed.configureTestingModule({
    imports: [Dashboard],
    providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
  });
  const fixture = TestBed.createComponent(Dashboard);
  const http = TestBed.inject(HttpTestingController);
  fixture.detectChanges();
  return { fixture, http, el: fixture.nativeElement as HTMLElement };
}

describe('Dashboard', () => {
  it('mostra os números, o gráfico, a tabela e quem está esperando', () => {
    const { fixture, http, el } = abrir();
    http.expectOne(`${URL}?meses=12`).flush(DADOS);
    fixture.detectChanges();
    expect(el.querySelector('[data-teste="aprovado"]')?.textContent?.trim()).toBe('R$ 1,90 mi');
    expect(el.querySelectorAll('.coluna')).toHaveLength(2);
    // Mes todo aprovado: so a parte clara.
    expect(el.querySelectorAll('.coluna:first-child .parte')).toHaveLength(1);
    expect(el.textContent).toContain('28 dias');
    el.querySelector<HTMLButtonElement>('.link')!.click();
    fixture.detectChanges();
    expect(el.querySelector('.quadro table')?.textContent).toContain('410.000,00');
  });

  it('na troca de período vale só a última resposta e o erro não deixa números antigos', () => {
    const { fixture, http, el } = abrir();
    http.expectOne(`${URL}?meses=12`).flush(DADOS);
    fixture.detectChanges();
    const botoes = el.querySelectorAll<HTMLButtonElement>('.periodos > button');
    botoes[1].click();
    const seis = http.expectOne(`${URL}?meses=6`);
    botoes[0].click();
    expect(seis.cancelled).toBe(true);
    http
      .expectOne(`${URL}?meses=3`)
      .flush({ message: 'Falhou' }, { status: 500, statusText: 'erro' });
    fixture.detectChanges();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Falhou');
    expect(el.querySelector('.numeros')).toBeNull();
  });

  it('baixa o CSV com as listas completas do período', () => {
    const { fixture, http, el } = abrir();
    http.expectOne(`${URL}?meses=12`).flush(DADOS);
    fixture.detectChanges();
    el.querySelector<HTMLButtonElement>('src-button[icone="bi-download"] button')!.click();
    http
      .expectOne(`${URL}?meses=12&completo=true`)
      .flush({ message: 'Falhou' }, { status: 500, statusText: 'erro' });
    fixture.detectChanges();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Falhou');
    // O erro ao baixar nao apaga a tela.
    expect(el.querySelector('.numeros')).not.toBeNull();

    const linhas = linhasCsv(DADOS);
    expect(linhas).toContainEqual(['12/2026', 410_000, 230_000]);
    expect(linhas.at(-1)).toEqual([
      '0007/26',
      'Cobertura Mirante',
      'Helena',
      52_900,
      '02/12/2026',
      28,
    ]);
  });

  it('escala com passos redondos e até quatro linhas', () => {
    expect(escala(410_000).linhas).toEqual([200_000, 400_000]);
    expect(escala(0).linhas).toEqual([]);
    for (const v of [1, 7, 99, 1234, 80_000, 999_999]) {
      expect(escala(v).linhas.length).toBeGreaterThan(0);
      expect(escala(v).linhas.length).toBeLessThanOrEqual(4);
    }
  });
});
