import type { SalesProposal } from '../types/salesHub';
import { computeProposalTotals, formatCurrencyBRL } from './salesHubCalc';

function formatDate(value: string): string {
  if (!value) return '—';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('pt-BR');
}

/** Monta o HTML autocontido de uma proposta pronta para impressão/"Salvar como PDF": aberto numa janela própria pra não depender de CSS de impressão do app inteiro. */
export function buildProposalPrintHtml(proposal: SalesProposal): string {
  const totals = computeProposalTotals(proposal.items, proposal.extraDiscountPercent);

  const itemsRows = proposal.items
    .map((item) => {
      const gross = item.unitPrice * item.quantity;
      const net = gross - gross * (item.discountPercent / 100);
      return `
        <tr>
          <td>${item.productName}</td>
          <td style="text-align:center">${item.quantity}</td>
          <td style="text-align:right">${formatCurrencyBRL(item.unitPrice)}</td>
          <td style="text-align:right">${item.discountPercent}%</td>
          <td style="text-align:right">${formatCurrencyBRL(net)}</td>
        </tr>`;
    })
    .join('');

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Proposta ${proposal.code}: TYTO</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: -apple-system, Segoe UI, Roboto, sans-serif; background: #ffffff; color: #1a1023; margin: 0; padding: 40px; }
  .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 3px solid #7c3aed; padding-bottom: 16px; margin-bottom: 24px; }
  .brand { font-weight: 900; font-size: 22px; letter-spacing: 0.05em; color: #4c1d95; }
  .brand span { color: #7c3aed; }
  .code { font-family: monospace; font-size: 12px; color: #787a84; }
  h1 { font-size: 20px; margin: 0 0 4px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px; }
  .box { border: 1px solid #e2d9f7; border-radius: 10px; padding: 14px 16px; }
  .box h3 { margin: 0 0 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #7c3aed; }
  .box p { margin: 2px 0; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
  th, td { padding: 10px 8px; font-size: 13px; border-bottom: 1px solid #eee; }
  th { text-align: left; text-transform: uppercase; font-size: 10px; letter-spacing: 0.05em; color: #787a84; }
  .totals { margin-left: auto; width: 320px; }
  .totals div { display: flex; justify-content: space-between; padding: 4px 0; font-size: 13px; }
  .totals .final { font-size: 20px; font-weight: 900; color: #4c1d95; border-top: 2px solid #7c3aed; margin-top: 8px; padding-top: 10px; }
  .conditions { margin-top: 24px; font-size: 13px; line-height: 1.6; }
  .accept { margin-top: 48px; display: flex; gap: 40px; }
  .accept div { flex: 1; border-top: 1px solid #999; padding-top: 8px; font-size: 12px; text-align: center; color: #787a84; }
  .footer { margin-top: 32px; font-size: 11px; color: #a1a3ad; text-align: center; }
</style>
</head>
<body>
  <div class="header">
    <div class="brand">TYTO<span>.code</span></div>
    <div class="code">Proposta ${proposal.code}<br/>Válida até ${formatDate(proposal.validUntil)}</div>
  </div>

  <h1>Proposta Comercial</h1>
  <p style="color:#787a84; margin-bottom: 24px;">Preparada especialmente para ${proposal.companyName}</p>

  <div class="grid">
    <div class="box">
      <h3>TYTO.code / Softhouse</h3>
      <p>Ecossistema TYTO: Vendas &amp; Parcerias</p>
      <p>comercial@tyto.club</p>
    </div>
    <div class="box">
      <h3>Cliente</h3>
      <p><strong>${proposal.companyName}</strong></p>
      <p>${proposal.clientName}</p>
    </div>
  </div>

  <table>
    <thead>
      <tr><th>Produto/Serviço</th><th style="text-align:center">Qtd.</th><th style="text-align:right">Valor Unit.</th><th style="text-align:right">Desconto</th><th style="text-align:right">Total</th></tr>
    </thead>
    <tbody>${itemsRows}</tbody>
  </table>

  <div class="totals">
    <div><span>Subtotal bruto</span><span>${formatCurrencyBRL(totals.grossTotal)}</span></div>
    <div><span>Descontos por item</span><span>-${formatCurrencyBRL(totals.itemDiscountTotal)}</span></div>
    <div><span>Desconto adicional (${proposal.extraDiscountPercent}%)</span><span>-${formatCurrencyBRL(totals.extraDiscountAmount)}</span></div>
    <div class="final"><span>Valor Final</span><span>${formatCurrencyBRL(totals.finalTotal)}</span></div>
  </div>

  <div class="conditions">
    <p><strong>Prazo:</strong> ${proposal.term || '—'}</p>
    <p><strong>Condições de pagamento:</strong> ${proposal.paymentConditions || '—'}</p>
    ${proposal.notes ? `<p><strong>Observações:</strong> ${proposal.notes}</p>` : ''}
    <p><strong>Vendedor responsável:</strong> ${proposal.sellerName}</p>
  </div>

  <div class="accept">
    <div>Assinatura: TYTO.code</div>
    <div>Assinatura: ${proposal.companyName}</div>
  </div>

  <div class="footer">Documento gerado pelo TYTO Sales Hub em ${new Date().toLocaleDateString('pt-BR')}.</div>
</body>
</html>`;
}

export function openProposalPrintWindow(proposal: SalesProposal): void {
  const html = buildProposalPrintHtml(proposal);
  const printWindow = window.open('', '_blank', 'noopener,noreferrer,width=900,height=1000');
  if (!printWindow) return;
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  setTimeout(() => printWindow.print(), 300);
}
