import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;

const notificationSchema = new mongoose.Schema(
    {
        recipient: { type: ObjectId, ref: "User", required: true },
        report: { type: ObjectId, ref: "Report", required: true },
        type: {
            type: String,
            enum: ["report_pending", "report_approved", "report_rejected", "status_updated"],
            required: true,
        },
        title: { type: String, required: true, trim: true },
        message: { type: String, required: true, trim: true },
        isRead: { type: Boolean, default: false },
    },
    { timestamps: true }
);

notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, isRead: 1 });

export default mongoose.model("Notification", notificationSchema);
