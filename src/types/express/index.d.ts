import { Request } from 'express';

declare global {
  namespace Express {
    interface Request {
      requestTime?: string;
      user?: {
        userId: string;
        email: string;
        role: string;
      };
    }
  }
}
