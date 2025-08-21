import {Request, Response } from "express";
import { NextFunction } from "express";
import  jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config( {path: ".env"} );    

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if( !authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "token is missing or invaild"});
    }

    const token = authHeader.split(" ")[1] as string;

    try {
        const decoded: any = jwt.verify (token, process.env.JWT_SECRET as string) ;
        (req as any ).email = decoded.email ;
        next(); 
    } catch (err) {
        console.log(`Error is ${err}`);
        return res.status(401).json({ message: "Inavild or expired token" });
    }
}
