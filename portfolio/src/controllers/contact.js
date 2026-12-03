const mailAddress = /^[^\s@<>,;:"()\\]+@[^\s@<>,;:"()\\]+\.[^\s@<>,;:"()\\]+$/u;
const singleLine = /^[^\u0000-\u001f\u007f]+$/u;

function trimmedText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function createContactController({ contacts, notify, logger }) {
  return async function saveContact(req, res) {
    const name = trimmedText(req.body?.name);
    const email = trimmedText(req.body?.email);
    const message = trimmedText(req.body?.message);
    const fields = {};

    if (name.length < 2 || name.length > 80 || !singleLine.test(name)) {
      fields.name = 'Enter a name between 2 and 80 characters on one line.';
    }
    if (email.length > 254 || !mailAddress.test(email) || !singleLine.test(email)) {
      fields.email = 'Enter a valid email address.';
    }
    if (message.length < 10 || message.length > 3000) {
      fields.message = 'Enter a message between 10 and 3,000 characters.';
    }
    if (Object.keys(fields).length) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Review the highlighted fields.', fields },
      });
    }

    const contact = { name, email, message };
    const id = await contacts.create(contact);
    let notification = notify ? 'sent' : 'disabled';
    try {
      await notify?.(contact);
    } catch {
      notification = 'failed';
      logger.error(`Portfolio SMTP notification failed for contact ${id}.`);
    }
    try {
      await contacts.setNotificationStatus(id, notification);
    } catch {
      logger.error(`Portfolio could not record the notification status for contact ${id}.`);
    }
    res.status(201).json({ data: { id: String(id) } });
  };
}
