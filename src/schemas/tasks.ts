import { Schema } from "mongoose";

export interface task{
    title: string,
    description: string,
    status: "Pending" | "In Progress" | "Completed",
    assignedTo: string,
    createdBy: string,
    createdAt?: Date,
    updateAt?: Date
}

export const TaskSchema = new Schema <task> ({
    
    title: { type: String, required: true },
    description: { type: String, required: true },
    status: { type: String, enum: ["Pending", "In progress", "Completed"], default: "Pending" },
    assignedTo: { type: String, required: true },
    createdBy: { type: String, required: true }

},
 { timestamps: true }
)
