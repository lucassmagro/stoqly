import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY)
const FROM = 'Stoqly <noreply@stoqly.app>'

export async function sendWelcomeEmail(to: string, name: string) {
  return resend.emails.send({
    from: FROM,
    to,
    subject: 'Bem-vindo ao Stoqly!',
    html: `
      <div style="font-family:Inter,sans-serif;max-width:480px;margin:0 auto;padding:32px 24px">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:24px">
          <div style="width:32px;height:32px;background:#2563EB;border-radius:8px;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:14px">S</div>
          <span style="font-size:18px;font-weight:600;color:#0F172A">Stoqly</span>
        </div>
        <h1 style="font-size:20px;font-weight:600;color:#0F172A;margin:0 0 8px">Olá, ${name}! 👋</h1>
        <p style="color:#475569;line-height:1.6;margin:0 0 20px">
          Seu negócio agora tem controle total de estoque e vendas com inteligência artificial.
          Configure seus produtos e comece a vender em minutos.
        </p>
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard"
           style="display:inline-block;background:#2563EB;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:500;font-size:14px">
          Acessar o Stoqly →
        </a>
        <p style="color:#94A3B8;font-size:12px;margin-top:32px">
          Você recebeu este e-mail porque criou uma conta no Stoqly.
        </p>
      </div>
    `,
  })
}

export async function sendStockAlertEmail(
  to: string,
  tenantName: string,
  alerts: Array<{ name: string; stock_current: number; stock_min: number; unit: string }>
) {
  const rows = alerts
    .map(
      (p) =>
        `<tr>
          <td style="padding:8px 12px;border-bottom:1px solid #E2E8F0;color:#0F172A">${p.name}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #E2E8F0;text-align:center;color:${p.stock_current === 0 ? '#EF4444' : '#F59E0B'};font-weight:600">
            ${p.stock_current === 0 ? 'Esgotado' : `${p.stock_current} ${p.unit}`}
          </td>
          <td style="padding:8px 12px;border-bottom:1px solid #E2E8F0;text-align:center;color:#475569">${p.stock_min} ${p.unit}</td>
        </tr>`
    )
    .join('')

  return resend.emails.send({
    from: FROM,
    to,
    subject: `⚠️ ${alerts.length} produto(s) com estoque baixo — ${tenantName}`,
    html: `
      <div style="font-family:Inter,sans-serif;max-width:560px;margin:0 auto;padding:32px 24px">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:24px">
          <div style="width:32px;height:32px;background:#2563EB;border-radius:8px;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:14px">S</div>
          <span style="font-size:18px;font-weight:600;color:#0F172A">Stoqly</span>
        </div>
        <div style="background:#FEF3C7;border:1px solid #FDE68A;border-radius:8px;padding:12px 16px;margin-bottom:20px">
          <p style="margin:0;color:#92400E;font-size:14px;font-weight:500">
            ⚠️ ${alerts.length} produto(s) de <strong>${tenantName}</strong> precisam de reposição
          </p>
        </div>
        <table style="width:100%;border-collapse:collapse;border:1px solid #E2E8F0;border-radius:8px;overflow:hidden">
          <thead>
            <tr style="background:#F8FAFC">
              <th style="padding:10px 12px;text-align:left;font-size:12px;color:#475569;font-weight:600">Produto</th>
              <th style="padding:10px 12px;text-align:center;font-size:12px;color:#475569;font-weight:600">Atual</th>
              <th style="padding:10px 12px;text-align:center;font-size:12px;color:#475569;font-weight:600">Mínimo</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/estoque?filter=alerts"
           style="display:inline-block;background:#2563EB;color:#fff;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:500;font-size:14px;margin-top:20px">
          Ver no Stoqly →
        </a>
      </div>
    `,
  })
}
