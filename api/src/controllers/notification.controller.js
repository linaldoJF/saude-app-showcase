import { prisma } from "../prisma/client.js";
import { sendPushNotification } from "../services/notification.service.js";

// Test push notification function
export async function sendTestPushNotification(req, res) {
  try {
    // Get the user
    const user = await prisma.usuario.findUnique({
      where: { id: req.user.id },
      select: { 
        id: true, 
        nome: true, 
        email: true, 
        tipo: true, 
        ativo: true, 
        unidadeSaude: true, 
        telefone: true,
        notificacoesSMS: true,
        notificacoesWhatsApp: true,
        expoPushToken: true,
      },
    });

    if (!user) {
      return res.status(404).json({ message: "Usuário não encontrado" });
    }

    // Check if user has a push token
    if (!user.expoPushToken) {
      return res.status(400).json({ message: "Usuário não possui token de push notification configurado" });
    }

    // Send test push notification
    const title = "Teste de Notificação";
    const body = "Esta é uma notificação de teste do sistema de saúde!";
    
    await sendPushNotification(user.expoPushToken, title, body);
    
    return res.json({ message: "Notificação de teste enviada com sucesso!" });
  } catch {
    console.error(JSON.stringify({ evento: 'notificacao_teste_indisponivel', correlationId: req.correlationId }));
    return res.status(500).json({ message: "Erro ao enviar notificação de teste" });
  }
}
