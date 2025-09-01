import { dataSource } from '../../database/config/ormconfig.default';
import { Transaction } from '../models/transaction.model';

export const transactionRepository = dataSource.getMongoRepository(Transaction);
