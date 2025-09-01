import { Expose } from 'class-transformer';

export class WalletResponse {
  @Expose()
  id!: string;

  @Expose()
  userId!: string;

  @Expose()
  balance!: number;

  @Expose()
  transactions!: string[];
}
