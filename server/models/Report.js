import mongoose from "mongoose";

export const STATUSES = ["pending", "approved", "in_progress", "resolved", "rejected"];

const { ObjectId } = mongoose.Schema.Types;

const reportSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true },
        category: { type: ObjectId, ref: "Category", required: true },
        description: { type: String, required: true, maxlength: 500 },
        incidentAt: { type: Date, required: true },
        severity: { type: String, enum: ["low", "medium", "high"], required: true },
        area: { type: String, required: true, trim: true },
        address: { type: String, required: true, trim: true },
        location: {
            type: { type: String, enum: ["Point"] },
            coordinates: { type: [Number], default: undefined },
        },
        reporter: { type: ObjectId, ref: "User", default: null },
        isAnonymous: { type: Boolean, default: false },
        trackingTokenHash: String,
        status: { type: String, enum: STATUSES, default: "pending" },
        rejectionReason: {
            type: String,
            required: function () {
                return this.status === "rejected";
            },
        },
    },
    { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ reporter: 1, createdAt: -1 });
reportSchema.index({ title: "text", description: "text" });
reportSchema.index(
    { trackingTokenHash: 1 },
    { unique: true, partialFilterExpression: { trackingTokenHash: { $type: "string" } } }
);

export default mongoose.model("Report", reportSchema);