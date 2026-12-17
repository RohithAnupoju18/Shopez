const Notification = require('../models/Notification');

module.exports = async function notify(user, title, message, type = 'general', link = '') {
  try {
    await Notification.create({ user, title, message, type, link });
  } catch (e) {
    console.error('notify failed', e.message);
  }
};
