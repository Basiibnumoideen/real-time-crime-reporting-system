import Notification from "../models/Notification.js";

export const listNotifications = async (req, res) => {
    const [items, unreadCount] = await Promise.all([
        Notification.find({ recipient: req.user._id })
            .sort({ createdAt: -1 })
            .limit(30),
        Notification.countDocuments({ recipient: req.user._id, isRead: false }),
    ]);

    res.json({ items, unreadCount });
};

export const markNotificationRead = async (req, res) => {
    const item = await Notification.findOneAndUpdate(
        { _id: req.params.id, recipient: req.user._id },
        { isRead: true },
        { returnDocument: "after" }
    );
    if (!item) {
        return res.status(404).json({ message: "Notification not found" });
    }
    return res.json(item);
};

export const markAllNotificationsRead = async (req, res) => {
    await Notification.updateMany({ recipient: req.user._id, isRead: false }, { isRead: true });
    res.json({ ok: true });
};
