import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;

  if (process.env.NODE_ENV !== 'production') {
    return 'development-only-change-before-production';
  }

  throw new Error('JWT_SECRET must be configured in production.');
};

export interface AuthRequest extends Request {
  user?: {
    userId: string;
  };
}

export const authenticate = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;

  if (authHeader) {
    const token = authHeader.split(' ')[1];

    jwt.verify(token, getJwtSecret(), (err, user) => {
      if (err) {
        return res.sendStatus(403);
      }

      req.user = user as { userId: string };
      next();
    });
  } else {
    res.sendStatus(401);
  }
};
