import { ObjectId } from 'mongodb';
import { Column, Entity, ObjectIdColumn } from 'typeorm';

export enum TransactionStatus {
  SUCCESS = 'success',
  FAILED = 'failed',
  PENDING = 'pending',
  REJECTED = 'rejected',
  INITIATOR_PAID = 'initiator_paid',
}

@Entity('transactions')
export class Transaction {
  @ObjectIdColumn()
  ['_id']: ObjectId;

  @Column()
  from: ObjectId;

  @Column()
  to: ObjectId;

  @Column()
  amount: number;

  @Column()
  status: TransactionStatus;

  @Column()
  timestamp: Date;

  @Column({ nullable: true })
  splitRequestId?: ObjectId;
}
