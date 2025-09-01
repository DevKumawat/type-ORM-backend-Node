import { dataSource } from '../../database/config/ormconfig.default';
import { SplitRequest } from '../models/split-request.model';

export const splitRequestRepository = dataSource.getMongoRepository(SplitRequest);
