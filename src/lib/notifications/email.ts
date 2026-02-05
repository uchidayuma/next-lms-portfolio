type EmailPayload = {
  to: string;
  template: string;
  data: Record<string, unknown>;
};

export async function queueEmail(payload: EmailPayload) {
  if (process.env.NODE_ENV !== 'production') {
    console.info('queueEmail (mock)', payload);
  }
  // TODO: Integrate with actual email service (e.g., Resend, SendGrid).
  return { queued: true };
}

