import { Schema, Types, model, Document } from "mongoose";

export interface ITask extends Document {
    _id: Types.ObjectId;
    title: string;
    description: string;
    status: "Pending" | "In Progress" | "Completed" | "In Review";
    priority: "Low" | "Medium" | "High";
    dueDate: Date;
    startDate?: Date;
    assignedTo: Types.ObjectId;
    assignedToEmail: string;
    createdBy: Types.ObjectId;
    createdByEmail: string;
    createdAt: Date;
    updatedAt: Date;
}

export const TaskSchema = new Schema<ITask>({
    title: { 
        type: String, 
        required: [true, 'Title is required'],
        trim: true,
        maxlength: [100, 'Title cannot be more than 100 characters']
    },
    description: { 
        type: String, 
        required: [true, 'Description is required'],
        trim: true
    },
    status: { 
        type: String, 
        enum: {
            values: ["Pending", "In Progress", "In Review", "Completed"],
            message: '{VALUE} is not a valid status'
        }, 
        default: "Pending" 
    },
    priority: {
        type: String,
        enum: ["Low", "Medium", "High"],
        default: "Medium"
    },
    dueDate: {
        type: Date,
        required: [true, 'Due date is required'],
        validate: {
            validator: function(value: Date) {
                return value > new Date();
            },
            message: 'Due date must be in the future'
        }
    },
    startDate: {
        type: Date,
        default: Date.now
    },
    assignedTo: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Assigned user is required']
    },
    assignedToEmail: {
        type: String,
        required: [true, 'Assigned user email is required'],
        lowercase: true,
        trim: true
    },
    createdBy: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    createdByEmail: {
        type: String,
        required: [true, 'Creator email is required'],
        lowercase: true,
        trim: true
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Indexes for better query performance
TaskSchema.index({ assignedTo: 1, status: 1 });
TaskSchema.index({ createdBy: 1, status: 1 });
TaskSchema.index({ dueDate: 1 });
TaskSchema.index({ priority: 1 });

export const Task = model<ITask>('Task', TaskSchema);
