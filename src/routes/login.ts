import { Request, Response } from "express";
import { User } from "../models/users.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../config/jwt_secret.js";

export class LoginController {
    static async Login (req: Request, res: Response) {
        const { email, password } = req.body;

        try{
        
        const findUser = await User.findOne({
            email
        })

        if (!findUser) return res.status(404).json({ message: "User not found" });

        const isMatch = await bcrypt.compare(password, findUser.password);

        if(!isMatch) return res.status(401).json({ message: "Incorrect credentials" });

        const token = jwt.sign( {email: findUser.email}, JWT_SECRET);
        if(!token) return res.status(411).json({ message: "unable to create token" });
        
        return res.status(200).json({ 
            message: "Login successfully",
            token: token
        })

    } catch (err) {
    return res.status(500).json({ messasge: "Internal server error" });
    }
}
}
