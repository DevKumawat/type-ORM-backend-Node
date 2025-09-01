import { dataSource } from '../../database/config/ormconfig.default';
import { User } from '../models/user.model';

export const userRepository = dataSource.getMongoRepository(User);
