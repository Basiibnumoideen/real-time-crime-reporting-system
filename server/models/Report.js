import mongoose from "mongoose";

export const STATUSES = ["pending", "approved", "in_progress", "resolved", "rejected"];
export const PUBLIC_STATUSES = ["approved", "in_progress", "resolved"];

const { ObjectId } = mongoose.Schema.Types;

const mediaSchema = new mongoose.Schema(
    {
        url: { type: String, required: true },
        type: { type: String, enum: ["image", "video"], required: true },
        publicId: { type: String, default: null },
    },
    { _id: false }
);

const reportSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true, maxlength: 140 },
        category: { type: ObjectId, ref: "Category", required: true },
        description: { type: String, required: true, trim: true, maxlength: 500 },
        incidentAt: { type: Date, required: true },
        severity: { type: String, enum: ["low", "medium", "high"], required: true },
        area: { type: String, required: true, trim: true, maxlength: 120 },
        address: { type: String, required: true, trim: true, maxlength: 250 },
        location: {
            type: { type: String, enum: ["Point"] },
            coordinates: { type: [Number], default: undefined },
        },
        media: { type: [mediaSchema], default: [] },
        reporter: { type: ObjectId, ref: "User", default: null },
        isAnonymous: { type: Boolean, default: false },
        trackingTokenHash: { type: String, select: false },
        status: { type: String, enum: STATUSES, default: "pending" },
        isSpam: { type: Boolean, default: false },
        reviewedBy: { type: ObjectId, ref: "User", default: null },
        reviewedAt: { type: Date, default: null },
        rejectionReason: {
            type: String,
            trim: true,
            required: function () {
                return this.status === "rejected";
            },
        },
    },
    { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ reporter: 1, createdAt: -1 });
reportSchema.index({ location: "2dsphere" }, { sparse: true });
reportSchema.index({ title: "text", description: "text", area: "text" });
reportSchema.index(
    { trackingTokenHash: 1 },
    { unique: true, partialFilterExpression: { trackingTokenHash: { $type: "string" } } }
);

export default mongoose.model("Report", reportSchema);