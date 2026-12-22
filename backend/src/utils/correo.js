// Envío de correo (recuperación de contraseña).
// Si hay SMTP configurado (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS,
// SMTP_FROM) envía con nodemailer. Si no, en desarrollo registra el enlace
// en consola para poder probar el flujo; en producción sin SMTP solo avisa
// en el log del servidor (sin exponer el enlace al cliente).
import nodemailer from 'nodemailer';

export async function enviarCorreoRecuperacion(email, enlace) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[demo] Enlace de recuperación para ${email}: ${enlace}`);
    } else {
      console.warn(
        'SMTP no configurado: no se pudo enviar el correo de recuperación. ' +
          'Configura SMTP_HOST/SMTP_USER/SMTP_PASS en el servidor.'
      );
    }
    return { enviado: false, enlaceDemo: process.env.NODE_ENV !== 'production' ? enlace : undefined };
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });

  await transporter.sendMail({
    from: SMTP_FROM || SMTP_USER,
    to: email,
    subject: 'Recupera tu contraseña de GymSaaS',
    text:
      `Hola,\n\nPediste restablecer tu contraseña de GymSaaS.\n` +
      `Abre este enlace (válido por 1 hora):\n${enlace}\n\n` +
      `Si no fuiste tú, ignora este mensaje.`,
  });
  return { enviado: true };
}
