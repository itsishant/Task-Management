import mongoose from "mongoose";
import { TaskSchema } from "../schemas/tasks.js";
import { task } from "../schemas/tasks.js";

export const Task = mongoose.model <task> ("Task", TaskSchema);
