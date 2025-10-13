import { init, send } from '@emailjs/browser';

// Initialize EmailJS
init({
  publicKey: "aioe0Zx7idgZXIxvN",
});

export async function sendMail(name, email, link) {
  const params = {
    name: name,
    email: email,
    link: link,
  };

  try {
    await send("service_9o6ttse", "template_aonf1vn", params);
    return { success: true };
  } catch (err) {
    console.error('EmailJS send error:', err);
    return { success: false, error: err.text || 'Failed to send email' };
  }
}