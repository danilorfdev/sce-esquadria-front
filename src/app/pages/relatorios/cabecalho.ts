import { Component, computed, input } from '@angular/core';
import { data } from '../../shared/formato';
import { DadosRelatorio } from './catalogo';

/** Cabecalho dos relatorios: empresa, relatorio, data/hora e a obra. */
@Component({
  selector: 'app-rel-cabecalho',
  styleUrl: './relatorio.scss',
  template: `
    @let o = dados().obra;
    @let p = dados().parametros;
    <header class="cab">
      <div>
        <div class="empresa">{{ p.empresaNome || 'SCE Esquadrias' }}</div>
        @if (p.empresaEndereco || p.empresaTelefone || p.empresaCnpj) {
          <div class="apagado">
            {{ p.empresaEndereco }}
            @if (p.empresaTelefone) {
              · {{ p.empresaTelefone }}
            }
            @if (p.empresaCnpj) {
              · CNPJ {{ p.empresaCnpj }}
            }
          </div>
        }
        <div class="titulo-rel">{{ titulo() }}</div>
      </div>
      <div class="direita">
        <div>Emitido em {{ agora }}</div>
        @if (o.data) {
          <div>Orçamento de {{ dataObra() }}</div>
        }
      </div>
      <div class="linha">
        <span><span class="rotulo">Obra</span> {{ o.numero }} — {{ o.nome }}</span>
        @if (mostrarCliente()) {
          @if (o.cliente?.nome ?? o.nomeCliente; as cliente) {
            <span><span class="rotulo">Cliente</span> {{ cliente }}</span>
          }
          @if (o.aosCuidados) {
            <span><span class="rotulo">A/C</span> {{ o.aosCuidados }}</span>
          }
          @if (o.endereco) {
            <span><span class="rotulo">Endereço</span> {{ o.endereco }}</span>
          }
          @if (o.telefone) {
            <span><span class="rotulo">Telefone</span> {{ o.telefone }}</span>
          }
        }
      </div>
    </header>
  `,
})
export class RelCabecalho {
  readonly dados = input.required<DadosRelatorio>();
  readonly titulo = input.required<string>();
  readonly mostrarCliente = input(true);

  protected readonly agora = new Date().toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
  protected readonly dataObra = computed(() => data(this.dados().obra.data));
}
