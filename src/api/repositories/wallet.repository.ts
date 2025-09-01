import { dataSource } from '../../database/config/ormconfig.default';
import { Wallet } from '../models/wallet.model';

export const walletRepository = dataSource.getMongoRepository(Wallet);
