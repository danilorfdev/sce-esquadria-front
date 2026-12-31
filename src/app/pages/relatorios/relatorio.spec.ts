import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { OPCOES_PADRAO, OpcoesRelatorio, RELATORIOS, TipoRelatorio } from './catalogo';
import { RelCustos } from './rel-custos';
import { RelOrcamento } from './rel-orcamento';
import { RelProducao } from './rel-producao';
import { Relatorio } from './relatorio';
import { DADOS_RELATORIO as D } from './relatorio.fixture';

const API = 'http://localhost:3000/api';

function desenhar(
  componente: Type<unknown>,
  tipo: TipoRelatorio,
  opcoes: Partial<OpcoesRelatorio> = {},
  dados = D,
): HTMLElement {
  TestBed.configureTestingModule({ imports: [componente], providers: [provideRouter([])] });
  const f = TestBed.createComponent(componente);
  f.componentRef.setInput('tipo', tipo);
  f.componentRef.setInput('dados', dados);
  f.componentRef.setInput('opcoes', { ...OPCOES_PADRAO, ...opcoes });
  f.componentRef.setInput('titulo', RELATORIOS.find((r) => r.tipo === tipo)!.nome);
  f.detectChanges();
  return f.nativeElement as HTMLElement;
}

const item = D.obra.itens[0];
const corte = D.calculo.itens[0].cortes[0];

describe('relatórios da obra', () => {
  it('planilha de orçamento: itens, total por extenso e observações', () => {
    const el = desenhar(RelOrcamento, 'planilha-orcamento');
    const texto = el.textContent!;
    expect(texto).toContain('Alupapa Esquadrias');
    expect(texto).toContain(D.obra.numero);
    expect(texto).toContain(item.esquadria.descricao);
    expect(el.querySelectorAll('tbody tr').length).toBe(
      D.obra.itens.filter((i) => i.calcula).length,
    );
    expect(el.querySelector('.extenso')!.textContent).toContain('reais');
    expect(texto).toContain('Validade da proposta');
    expect(texto).not.toContain('Peso unit.');
  });

  it('cabeçalho com a logo e os dados da empresa', () => {
    const logo = 'data:image/png;base64,iVBORw0KGgo=';
    const parametros = {
      ...D.parametros,
      empresaNome: 'Exemplo',
      empresaRazaoSocial: 'Exemplo Ltda',
      empresaCnpj: '11.222.333/0001-81',
      empresaRua: 'Rua A',
      empresaNumero: '100',
      empresaCidade: 'Belo Horizonte',
      empresaUf: 'MG',
      empresaTelefone: '(31) 3333-4444',
      empresaSite: 'www.exemplo.com',
    };
    const el = desenhar(RelOrcamento, 'planilha-orcamento', {}, { ...D, logo, parametros });
    expect(el.querySelector<HTMLImageElement>('.cab .logo')!.src).toBe(logo);
    expect(el.querySelector('.empresa')!.textContent!.trim()).toBe('Exemplo');
    const linhas = [...el.querySelectorAll('.identidade .apagado')].map((l) => l.textContent);
    expect(linhas).toEqual([
      'Exemplo Ltda · CNPJ 11.222.333/0001-81',
      'Rua A, 100 - Belo Horizonte/MG',
      '(31) 3333-4444 · www.exemplo.com',
    ]);
  });

  it('planilha de especificação mostra os pesos e as considerações', () => {
    const texto = desenhar(RelOrcamento, 'planilha-orcamento', { comPesos: true }).textContent!;
    expect(texto).toContain('Planilha de especificação');
    expect(texto).toContain('Peso unit.');
    expect(texto).toContain('aproveitamento dos materiais');
  });

  it('espelho, espelho resumido e medição', () => {
    expect(desenhar(RelOrcamento, 'espelho').textContent).toContain('Aprovado pelo cliente');
    TestBed.resetTestingModule();
    const resumido = desenhar(RelOrcamento, 'espelho-resumido');
    expect(resumido.querySelector('tfoot')!.textContent).toContain('m²');
    TestBed.resetTestingModule();
    const medicao = desenhar(RelOrcamento, 'planilha-medicao', { item: item.numero });
    expect(medicao.querySelectorAll('.bloco').length).toBe(1);
    expect(medicao.querySelectorAll('.bloco tbody tr').length).toBe(Math.min(item.quantidade, 30));
  });

  it('análise de custo com venda e lucro; resumo; acessórios', () => {
    const analise = desenhar(RelCustos, 'analise-custo').textContent!;
    expect(analise).toContain('Informações da perda');
    expect(analise).toContain('Lucro');
    TestBed.resetTestingModule();
    expect(desenhar(RelCustos, 'analise-custo-resumo').textContent).toContain(
      'Total de sólidos e tubulares',
    );
    for (const modo of ['sintetico', 'embalagem', 'item'] as const) {
      TestBed.resetTestingModule();
      const el = desenhar(RelCustos, 'acessorios', { modoAcessorios: modo });
      expect(el.textContent).toContain(D.calculo.acessorios[0].material.codigo);
    }
  });

  it('folha de corte com e sem rubricas', () => {
    const el = desenhar(RelProducao, 'folha-corte', { item: D.calculo.itens[0].numero });
    expect(el.textContent).toContain(corte.material.codigo);
    expect(el.querySelector('.rubricas')).not.toBeNull();
    expect(el.querySelectorAll('.caixa-ok').length).toBeGreaterThan(0);
    TestBed.resetTestingModule();
    const conf = desenhar(RelProducao, 'folha-corte', { comRubricas: false });
    expect(conf.textContent).toContain('Folha para conferência');
    expect(conf.querySelector('.rubricas')).toBeNull();
  });

  it('barras, orientação, cortes por medida, sobras, vidros, composição e etiquetas', () => {
    const g = D.calculo.aproveitamento.grupos[0];
    for (const tipo of ['orientacao-corte', 'cortes-medida', 'barras', 'barras-item'] as const) {
      TestBed.resetTestingModule();
      expect(desenhar(RelProducao, tipo).textContent).toContain(g.codigo);
    }
    TestBed.resetTestingModule();
    expect(desenhar(RelProducao, 'sobras').textContent).toContain('Peso total das sobras');
    TestBed.resetTestingModule();
    expect(desenhar(RelProducao, 'corte-vidro').textContent).toContain(
      D.calculo.vidros[0].material.codigo,
    );
    TestBed.resetTestingModule();
    const comp = desenhar(RelProducao, 'composicao', { item: item.numero });
    expect(comp.querySelectorAll('tbody tr').length).toBe(
      D.composicao!.filter((l) => l.item.numero === item.numero).length,
    );
    TestBed.resetTestingModule();
    const etq = desenhar(RelProducao, 'etiquetas', { item: item.numero });
    expect(etq.querySelectorAll('.etiqueta').length).toBe(item.quantidade);
    TestBed.resetTestingModule();
    const vid = desenhar(RelProducao, 'etiquetas', { modoEtiquetas: 'vidro' });
    expect(vid.querySelectorAll('.etiqueta').length).toBe(
      D.calculo.itens.flatMap((i) => i.vidros).reduce((t, v) => t + v.quantidade, 0),
    );
  });

  it('a página carrega tudo e avisa quando ainda não há preço', () => {
    TestBed.configureTestingModule({
      imports: [Relatorio],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { paramMap: convertToParamMap({ id: '9', tipo: 'planilha-orcamento' }) },
          },
        },
      ],
    });
    const f = TestBed.createComponent(Relatorio);
    const http = TestBed.inject(HttpTestingController);
    http
      .expectOne(`${API}/obras/9/preco?contramarco=true`)
      .flush({ message: 'sem preço' }, { status: 400, statusText: 'Bad Request' });
    http.expectOne(`${API}/obras/9`).flush(D.obra);
    http.expectOne(`${API}/obras/9/calculo?contramarco=true`).flush(D.calculo);
    http.expectOne(`${API}/parametros`).flush(D.parametros);
    http.expectOne(`${API}/parametros/logo`).flush({ logo: null });
    http.expectOne(`${API}/cores`).flush(D.cores);
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.alert-warning')!.textContent).toContain('ainda não tem preço');
    expect(el.querySelector('app-rel-orcamento')).not.toBeNull();
    expect(el.querySelector('.extenso')).toBeNull();
  });
});
