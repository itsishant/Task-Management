import mongoose from "mongoose";
import { Schema } from "mongoose";
import { required } from "zod/v4-mini";

export interface user {
    name: string,
    password: string,
    email: string,
    role: "Admin" | "Manager" | "User"
}

export const userSchema = new Schema <user> ({
    name: {type: String, required: true},
    password: {type: String, required: true},
    email: {type: String, required: true, unique: true},
    role: { type: String, enum: ["Admin", "Manager", "User"], default: "User"} 
})
