import prisma from '../prisma/client.js';
import { sendStatusEmail } from '../utils/email.js';
import { sendStatusWhatsApp } from './whatsapp.service.js';

// Expo Push Notification Service
import { Expo } from 'expo-server-sdk';

const expo = new Expo();

/**
 * Envia notificação push via Expo
 */
async function sendPushNotification(expoPushToken, title, body, data = {}) {
  // Verifica se é um token válido
  if (!Expo.isExpoPushToken(expoPushToken)) {
    console.warn('Token de notificação inválido.');
    return false;
  }

  const message = {
    to: expoPushToken,
    sound: 'default',
    title,
    body,
    data,
    priority: 'high'
  };

  try {
    const chunks = expo.chunkPushNotifications([message]);
    
    for (const chunk of chunks) {
      await expo.sendPushNotificationsAsync(chunk);
    }
    
    return true;
  } catch {
    console.error('Erro ao enviar notificação push.');
    return false;
  }
}

// Send notification about status change
export async function sendStatusChangeNotification(solicitacaoId, estadoConfirmado) {
  try {
    // Get the solicitacao with user details
    const registro = await prisma.solicitacao.findUnique({
      where: { id: solicitacaoId },
      select: {
        tipo: true,
        tipoServico: true,
        status: true,
        feedbackResposta: true,
        usuario: {
          select: {
            nome: true,
            email: true,
            ativo: true,
            telefone: true,
            telefoneVerificado: true,
            notificacoesSMS: true,
            notificacoesWhatsApp: true,
            notificacoesEmail: true,
            expoPushToken: true
          }
        }
      }
    });
    
    if (!registro?.usuario.ativo) return;

    const solicitacao = estadoConfirmado ?? registro;
    const user = registro.usuario;
    
    // Format the service type
    const serviceType = solicitacao.tipo === 'EXAME' ? 'Exame' : 
                       (solicitacao.tipoServico ? solicitacao.tipoServico.replace('_', ' ') : 'Serviço');
    
    // Format the status
    const statusMap = {
      'APROVADA': 'ACEITO',
      'REJEITADA': 'REJEITADO',
      'PENDENTE': 'PENDENTE'
    };
    
    const statusText = statusMap[solicitacao.status] || solicitacao.status;
    const feedback = solicitacao.feedbackResposta || null;
    
    // Create notification message for push/SMS
    let message = `Status da sua solicitação atualizado para: ${statusText}\n`;
    message += `Tipo: ${serviceType}\n`;
    if (feedback) {
      message += `\nMensagem:\n${feedback}`;
    }
    
    // ========== E-MAIL (SendGrid) ==========
    const emailEnabled = user.notificacoesEmail !== false && user.email;
    if (emailEnabled) {
      try {
        await sendStatusEmail(user.email, user.nome, serviceType, solicitacao.status, feedback);
      } catch {
        console.error('Falha ao enviar notificação por e-mail.');
      }
    }
    
    // ========== WHATSAPP (Meta Business API) ==========
    const whatsappEnabled = user.notificacoesWhatsApp !== false && user.telefone && user.telefoneVerificado;
    if (whatsappEnabled) {
      try {
        await sendStatusWhatsApp(user.telefone, user.nome, serviceType, solicitacao.status, feedback);
      } catch {
        console.error('Falha ao enviar notificação por WhatsApp.');
      }
    }
    
    // ========== PUSH NOTIFICATION (Expo) ==========
    const pushEnabled = !!user.expoPushToken;
    if (pushEnabled) {
      try {
        const title = `Status Atualizado: ${statusText}`;
        await sendPushNotification(user.expoPushToken, title, message, {
          solicitacaoId,
          tipo: serviceType,
          status: solicitacao.status
        });
      } catch {
        console.error('Falha ao enviar notificação push.');
      }
    }
    
  } catch {
    console.error('Erro ao enviar notificações de status.');
  }
}

// Export the sendPushNotification function for use in other controllers
export { sendPushNotification };
