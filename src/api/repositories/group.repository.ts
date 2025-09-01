import { dataSource } from '../../database/config/ormconfig.default';
import { Group } from '../models/group.model';

export const groupRepository = dataSource.getMongoRepository(Group);
