import 'dotenv/config';
import bcrypt from 'bcryptjs';
import prisma from '../src/prisma/client.js';

const url = new URL(process.env.DATABASE_URL || 'postgresql://invalid/invalid');
const password = process.env.LOCAL_FIXTURE_PASSWORD;
if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
  || !/^\/saude_reconstrucao(?:_[a-z0-9_]+)?$/.test(url.pathname)
  || process.env.NODE_ENV === 'production'
  || !password || password.length < 16 || Buffer.byteLength(password) > 72) {
  throw new Error('Use um banco local saude_reconstrucao e LOCAL_FIXTURE_PASSWORD de 16 a 72 bytes.');
}

try {
  const senhaHash = await bcrypt.hash(password, 12);
  for (const [login, nome, tipo] of [
    ['cidadao', 'Cidadao Ficticio', 'SECUNDARIO'],
    ['profissional', 'Profissional Ficticio', 'PRIMARIO'],
    ['especialista', 'Especialista Ficticio', 'FISIOTERAPIA'],
  ]) {
    const email = login + '@example.test';
    await prisma.usuario.upsert({
      where: { email },
      update: {},
      create: {
        email, login, nome, tipo, senhaHash, unidadeSaude: 'UNIDADE_1',
        notificacoesSMS: false, notificacoesWhatsApp: false, notificacoesEmail: false,
      },
    });
  }
  console.log('Três contas fictícias prontas para uso.');
} catch {
  console.error('Falha ao preparar contas fictícias.');
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
