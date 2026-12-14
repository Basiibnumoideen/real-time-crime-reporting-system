import mongoose from "mongoose";
import { STATUSES } from "./Report.js";

const { ObjectId } = mongoose.Schema.Types;

const statusHistorySchema = new mongoose.Schema(
    {
        report: { type: ObjectId, ref: "Report", required: true },
        fromStatus: { type: String, enum: STATUSES, default: null },
        toStatus: { type: String, enum: STATUSES, required: true },
        changedBy: { type: ObjectId, ref: "User", default: null },
        note: { type: String, trim: true },
    },
    { timestamps: { createdAt: true, updatedAt: false }, collection: "statusHistory" }
);

statusHistorySchema.index({ report: 1, createdAt: 1 });

export default mongoose.model("StatusHistory", statusHistorySchema);