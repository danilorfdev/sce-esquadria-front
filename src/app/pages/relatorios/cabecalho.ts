import { Component, computed, input } from '@angular/core';
import { Parametros } from '../../core/parametros-api';
import { data } from '../../shared/formato';
import { DadosRelatorio } from './catalogo';

const juntar = (partes: (string | null | undefined | false)[], separador: string): string =>
  partes.filter(Boolean).join(separador);

/** Linhas da empresa abaixo do nome. As vazias nao aparecem. */
export function linhasEmpresa(p: Parametros): string[] {
  const endereco =
    juntar(
      [
        juntar([p.empresaRua, p.empresaNumero], ', '),
        p.empresaComplemento,
        p.empresaBairro,
        juntar([p.empresaCidade, p.empresaUf], '/'),
        p.empresaCep && `CEP ${p.empresaCep}`,
      ],
      ' - ',
    ) || p.empresaEndereco;
  return [
    juntar(
      [
        // Sem nome fantasia, a razao social ja e o titulo.
        p.empresaNome && p.empresaRazaoSocial !== p.empresaNome && p.empresaRazaoSocial,
        p.empresaCnpj && `CNPJ ${p.empresaCnpj}`,
        p.empresaInscricaoEstadual && `IE ${p.empresaInscricaoEstadual}`,
      ],
      ' · ',
    ),
    endereco ?? '',
    juntar([p.empresaTelefone, p.empresaEmail, p.empresaSite], ' · '),
  ].filter(Boolean);
}

/** Cabecalho dos relatorios: empresa, relatorio, data/hora e a obra. */
@Component({
  selector: 'app-rel-cabecalho',
  styleUrl: './relatorio.scss',
  template: `
    @let o = dados().obra;
    @let p = dados().parametros;
    <header class="cab">
      <div>
        <div class="identidade">
          @if (dados().logo; as logo) {
            <img class="logo" [src]="logo" alt="Logo da empresa" />
          }
          <div>
            <div class="empresa">
              {{ p.empresaNome || p.empresaRazaoSocial || 'SCE Esquadrias' }}
            </div>
            @for (linha of empresa(); track $index) {
              <div class="apagado">{{ linha }}</div>
            }
          </div>
        </div>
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
  protected readonly empresa = computed(() => linhasEmpresa(this.dados().parametros));
  protected readonly dataObra = computed(() => data(this.dados().obra.data));
}
