const express = require('express');
const NotificationService = require('../services/notificationService');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', async (req, res) => {
  try {
    const io = req.app.get('io');
    const notificationService = new NotificationService(io);
    const isRead = req.query.isRead === undefined
      ? undefined
      : req.query.isRead === 'true' || req.query.isRead === '1';

    const notifications = await notificationService.getUserNotifications(req.user.id, {
      limit: req.query.limit,
      offset: req.query.offset,
      type: req.query.type,
      isRead
    });

    res.json({ success: true, data: notifications });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/unread/count', async (req, res) => {
  try {
    const io = req.app.get('io');
    const notificationService = new NotificationService(io);
    const count = await notificationService.countUnread(req.user.id);
    res.json({ success: true, data: { count } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/read-all', async (req, res) => {
  try {
    const io = req.app.get('io');
    const notificationService = new NotificationService(io);
    await notificationService.markAllAsRead(req.user.id);
    res.json({ success: true, message: 'Toutes les notifications ont été marquées comme lues' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/:id/read', async (req, res) => {
  try {
    const io = req.app.get('io');
    const notificationService = new NotificationService(io);
    const updated = await notificationService.markAsRead(req.params.id, req.user.id);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Notification non trouvée' });
    }
    return res.json({ success: true, message: 'Notification marquée comme lue' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const io = req.app.get('io');
    const notificationService = new NotificationService(io);
    const deleted = await notificationService.deleteNotification(req.params.id, req.user.id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Notification non trouvée' });
    }
    return res.json({ success: true, message: 'Notification supprimée' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/', async (req, res) => {
  try {
    const io = req.app.get('io');
    const notificationService = new NotificationService(io);
    await notificationService.deleteAllNotifications(req.user.id);
    return res.json({ success: true, message: 'Toutes les notifications ont été supprimées' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
