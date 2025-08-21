import mongoose from "mongoose";
import { userSchema } from "../schemas/users.js";
import { user } from "../schemas/users.js";

export const User = mongoose.model <user> ("User", userSchema);

