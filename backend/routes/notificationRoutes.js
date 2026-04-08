// Route pour compter les notifications non lues
router.get('/unread/count', protect, async (req, res) => {
  try {
    const io = req.app.get('io');
    const notificationService = new NotificationService(io);
    const count = await notificationService.countUnread(req.user.id);
    res.json({ count });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});