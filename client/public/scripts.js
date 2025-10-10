(function () {
  // Initialize EmailJS with your public key
  emailjs.init({
    publicKey: "aioe0Zx7idgZXIxvN",
  });
})();

/**
 * Sends an email using EmailJS.
 * @param {string} name The recipient's name.
 * @param {string} email The recipient's email address.
 * @param {string} link The verification link.
 * @returns {Promise<{success: boolean, error?: string}>}
 */
async function sendMail(name, email, link) {
  const params = {
    name: name,
    email: email,
    link: link,
  };

  try {
    await emailjs.send("service_9o6ttse", "template_aonf1vn", params);
    return { success: true };
  } catch (err) {
    console.error('EmailJS send error:', err);
    return { success: false, error: err.text || 'Failed to send email' };
  }
}
