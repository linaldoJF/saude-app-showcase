import axios from 'axios';

/**
 * WhatsApp Business Cloud API Service
 * 
 * Configuração necessária no .env:
 * - WHATSAPP_PHONE_NUMBER_ID: ID do número de telefone no Meta Business
 * - WHATSAPP_ACCESS_TOKEN: Token de acesso permanente da API
 * - WHATSAPP_VERIFY_TOKEN: Token para verificação do webhook (opcional)
 */

const WHATSAPP_API_URL = 'https://graph.facebook.com/v18.0';

const hasWhatsApp = !!(
  process.env.WHATSAPP_PHONE_NUMBER_ID &&
  process.env.WHATSAPP_ACCESS_TOKEN
);

if (hasWhatsApp) {
  console.log('✅ WhatsApp Business API configurado');
} else {
  console.warn('WhatsApp Business API sem configuração. Envio desabilitado.');
}

/**
 * Formata número de telefone para o padrão internacional
 * @param {string} phone - Número de telefone
 * @returns {string} - Número formatado (ex: 5582999999999)
 */
function formatPhoneNumber(phone) {
  // Remove todos os caracteres não numéricos
  let cleaned = phone.replace(/\D/g, '');
  
  // Se começar com 0, remove
  if (cleaned.startsWith('0')) {
    cleaned = cleaned.substring(1);
  }
  
  // Se não começar com 55 (Brasil), adiciona
  if (!cleaned.startsWith('55')) {
    cleaned = '55' + cleaned;
  }
  
  return cleaned;
}

/**
 * Envia mensagem de texto simples via WhatsApp
 * @param {string} to - Número de telefone do destinatário
 * @param {string} message - Mensagem a ser enviada
 */
export async function sendWhatsAppMessage(to, message) {
  const formattedPhone = formatPhoneNumber(to);
  
  if (!hasWhatsApp) {
    return { messageId: 'dev-wa-' + Date.now(), success: true };
  }

  try {
    const response = await axios.post(
      `${WHATSAPP_API_URL}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: formattedPhone,
        type: 'text',
        text: {
          preview_url: false,
          body: message
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );

    return {
      messageId: response.data.messages?.[0]?.id || 'wa-' + Date.now(),
      success: true
    };
  } catch {
    throw new Error('Erro ao enviar mensagem por WhatsApp.');
  }
}

/**
 * Envia mensagem usando template pré-aprovado
 * @param {string} to - Número de telefone do destinatário
 * @param {string} templateName - Nome do template aprovado no Meta Business
 * @param {string} languageCode - Código do idioma (ex: pt_BR)
 * @param {Array} components - Componentes do template (parâmetros)
 */
export async function sendWhatsAppTemplate(to, templateName, languageCode = 'pt_BR', components = []) {
  const formattedPhone = formatPhoneNumber(to);
  
  if (!hasWhatsApp) {
    return { messageId: 'dev-wa-tmpl-' + Date.now(), success: true };
  }

  try {
    const response = await axios.post(
      `${WHATSAPP_API_URL}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: formattedPhone,
        type: 'template',
        template: {
          name: templateName,
          language: {
            code: languageCode
          },
          components
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
          'Content-Type': 'application/json'
        }
      }
    );

    return {
      messageId: response.data.messages?.[0]?.id || 'wa-tmpl-' + Date.now(),
      success: true
    };
  } catch {
    throw new Error('Erro ao enviar template por WhatsApp.');
  }
}

/**
 * Notificação de boas-vindas
 */
export async function sendWelcomeWhatsApp(to, nome) {
  const message = `🏥 *Saúde App · Demonstração*

Olá ${nome}! 👋

Boas-vindas à demonstração do Saúde App. Acompanhe suas solicitações no Histórico.

_Saúde App · Demonstração_`;

  return sendWhatsAppMessage(to, message);
}

/**
 * Notificação de mudança de status
 */
export async function sendStatusWhatsApp(to, nome, tipo, status, feedback) {
  const statusEmojis = {
    'APROVADA': '✅',
    'REJEITADA': '❌',
    'PENDENTE': '⏳'
  };

  const statusLabels = {
    'APROVADA': 'APROVADO',
    'REJEITADA': 'REJEITADO',
    'PENDENTE': 'PENDENTE'
  };

  const emoji = statusEmojis[status] || '📋';
  const label = statusLabels[status] || status;

  let message = `🏥 *Saúde App · Demonstração*

Olá ${nome}! 👋

Sua solicitação de *${tipo}* teve o status atualizado:

${emoji} *Status: ${label}*`;

  if (feedback) {
    message += `

📝 *Observação:*
${feedback}`;
  }

  message += `

Acesse o app para mais detalhes.

_Saúde App · Demonstração_`;

  return sendWhatsAppMessage(to, message);
}

/**
 * Notificação de lembrete de agendamento
 */
export async function sendReminderWhatsApp(to, nome, tipo, data, horario, local) {
  const message = `🏥 *Saúde App · Demonstração*

Olá ${nome}! 👋

🔔 *Lembrete de Agendamento*

Você tem um compromisso agendado:

📋 *Tipo:* ${tipo}
📅 *Data:* ${data}
⏰ *Horário:* ${horario}
📍 *Local:* ${local}

Não esqueça de levar seus documentos!

_Saúde App · Demonstração_`;

  return sendWhatsAppMessage(to, message);
}

export default {
  sendWhatsAppMessage,
  sendWhatsAppTemplate,
  sendWelcomeWhatsApp,
  sendStatusWhatsApp,
  sendReminderWhatsApp
};
