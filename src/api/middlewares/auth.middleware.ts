import { Request as ExpressRequest, NextFunction, Response } from 'express';
import * as jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';
import { dataSource } from '../../database/config/ormconfig.default';
import { env } from '../../env';
import { User } from '../models/user.model';

const JWT_SECRET = env.jwtSecret;

interface Request extends ExpressRequest {
  user?: User;
}

export const verifyToken = async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ message: 'Access token missing' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: number };
    const userId = new ObjectId(decoded.id);
    const userRepo = dataSource.getRepository(User);
    const user = await userRepo.findOne({ where: { ['_id']: userId } });

    if (!user) {
      return res.status(401).json({ message: 'Invalid token: user not found' });
    }

    req.user = user;
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Token verification failed', error });
  }
};
