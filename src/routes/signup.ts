import { User } from "../models/users.js";
import zod, { email } from "zod";
import express, {Request, Response} from "express"
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config({ path: " .env" });

const SignUpZod = zod.object({
    name: zod.string(),
    password: zod.string().min(6),
    email: zod.email()
})

export class SignUpController {
    static async Signup (req: Request, res: Response) {
        const { name, password, email, role } = req.body;

        const result = SignUpZod.safeParse(req.body);
        if(!result) return res.status(411).json({ message: "Please enter correct details" });

        const existingUser = await User.findOne({
            email
        })

        if(existingUser) return res.status(411).json({ message: "User already exists" });

        const hashPassword = await bcrypt.hash(password, 10);
        try {
            const createUser = await User.create({
                name,
                password: hashPassword,
                email,
                role
            })

            if(!createUser) return res.status(411).json({ message: "unable to create user" });

            const token = await jwt.sign( { email: createUser.email, role: createUser.role } 
                , process.env.JWT_SECRET as string);

            if(!token) return res.status(411).json({ message: "Unable to create token" });

            return res.status(200).json({
                message: "User created successfully",
                token: token
            })

        } catch (err) {
            return res.status(500).json({
                message: "Internal server error"
            })
        }
    }
}
