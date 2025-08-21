import { User } from "../models/users.js";
import { Request, Response, NextFunction } from "express";

export const authRole = (...roles: string[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const email = (req as any).email;
    if (!email) return res.status(401).json({ message: "Unauthorized" });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: "User not found" });

    if (!roles.includes(user.role)) {
      return res.status(403).json({ message: "You have no access" });
    }
    next();
  };
};
