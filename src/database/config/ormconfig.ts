import { DataSource, DataSourceOptions } from 'typeorm';
import { env } from '../../env';

const config: DataSourceOptions = {
  type: 'mongodb',
  url: env.db.DB_URL,
  synchronize: env.db.synchronize,
  logging: env.db.logging === 'true',
  entities: env.app.dirs.entities,
  ssl: env.db.ssl,
  database: env.db.database,
};
export const dataSource = new DataSource(config);
