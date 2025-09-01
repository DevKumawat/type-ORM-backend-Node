import { Expose } from 'class-transformer';

export class TransactionResponse {
  @Expose()
  id!: string;

  @Expose()
  from!: string;

  @Expose()
  to!: string;

  @Expose()
  amount!: number;

  @Expose()
  status!: string;

  @Expose()
  timestamp!: Date;
}
