import sgMail from '@sendgrid/mail';

// Configura SendGrid se a API key estiver disponível
const hasSendGrid = !!process.env.SENDGRID_API_KEY;

if (hasSendGrid) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
  console.log('✅ SendGrid configurado com sucesso');
} else {
  console.warn('SENDGRID_API_KEY ausente. Envio de e-mail desabilitado.');
}

function textoHtml(valor) {
  const entidades = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(valor).replace(/[&<>"']/g, (caractere) => entidades[caractere]);
}

/**
 * Envia e-mail via SendGrid quando configurado.
 */
export async function sendMail({ to, subject, text, html }) {
  if (!to) throw new Error('sendMail: "to" é obrigatório');

  const fromEmail = process.env.SENDGRID_FROM_EMAIL || process.env.MAIL_FROM || 'no-reply@saude-app.local';

  if (!hasSendGrid) {
    return { messageId: 'dev-' + Date.now() };
  }

  try {
    const msg = {
      to,
      from: fromEmail,
      subject,
      text,
      html
    };

    const response = await sgMail.send(msg);
    return { messageId: response[0]?.headers?.['x-message-id'] || 'sg-' + Date.now() };
  } catch {
    throw new Error('Erro ao enviar e-mail via SendGrid.');
  }
}

/**
 * Envia e-mail de boas-vindas
 */
export async function sendWelcomeEmail(to, nome) {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #0ea5e9, #14b8a6); padding: 30px; text-align: center;">
        <h1 style="color: white; margin: 0;">Bem-vindo ao Saúde App!</h1>
      </div>
      <div style="padding: 30px; background: #f8fafc;">
        <p style="font-size: 16px; color: #334155;">Olá <strong>${textoHtml(nome)}</strong>,</p>
        <p style="font-size: 16px; color: #334155;">Sua conta foi criada com sucesso no Saúde App de demonstração.</p>
        <p style="font-size: 16px; color: #334155;">Agora você pode:</p>
        <ul style="color: #334155;">
          <li>Solicitar atendimento e exames</li>
          <li>Acompanhar suas solicitações</li>
          <li>Receber notificações sobre o status</li>
        </ul>
        <p style="font-size: 14px; color: #64748b; margin-top: 30px;">Atenciosamente,<br>Equipe do Saúde App</p>
      </div>
    </div>
  `;

  return sendMail({
    to,
    subject: 'Bem-vindo ao Saúde App · Demonstração',
    text: `Olá ${nome}, sua conta foi criada com sucesso no Sistema de Saúde.`,
    html
  });
}

/**
 * Envia e-mail de notificação de status
 */
export async function sendStatusEmail(to, nome, tipo, status, feedback) {
  const statusColors = {
    'APROVADA': '#10b981',
    'REJEITADA': '#ef4444',
    'PENDENTE': '#f59e0b'
  };

  const statusLabels = {
    'APROVADA': 'APROVADO',
    'REJEITADA': 'REJEITADO', 
    'PENDENTE': 'PENDENTE'
  };

  const color = statusColors[status] || '#64748b';
  const label = statusLabels[status] || status;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #0ea5e9, #14b8a6); padding: 30px; text-align: center;">
        <h1 style="color: white; margin: 0;">Atualização de Solicitação</h1>
      </div>
      <div style="padding: 30px; background: #f8fafc;">
        <p style="font-size: 16px; color: #334155;">Olá <strong>${textoHtml(nome)}</strong>,</p>
        <p style="font-size: 16px; color: #334155;">Sua solicitação de <strong>${textoHtml(tipo)}</strong> teve o status atualizado:</p>
        <div style="background: ${color}; color: white; padding: 15px 25px; border-radius: 10px; text-align: center; margin: 20px 0;">
          <strong style="font-size: 18px;">${textoHtml(label)}</strong>
        </div>
        ${feedback ? `<p style="font-size: 14px; color: #334155; background: #e2e8f0; padding: 15px; border-radius: 8px;"><strong>Observação:</strong> ${textoHtml(feedback)}</p>` : ''}
        <p style="font-size: 14px; color: #64748b; margin-top: 30px;">Atenciosamente,<br>Equipe do Saúde App</p>
      </div>
    </div>
  `;

  return sendMail({
    to,
    subject: `Solicitação ${label} - Saúde App`,
    text: `Olá ${nome}, sua solicitação de ${tipo} foi ${label}. ${feedback || ''}`,
    html
  });
}

export default { sendMail, sendWelcomeEmail, sendStatusEmail };
