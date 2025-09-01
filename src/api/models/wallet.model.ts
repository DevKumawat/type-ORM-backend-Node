import { ObjectId } from 'mongodb';
import { Column, Entity, ObjectIdColumn } from 'typeorm';

@Entity('wallets')
export class Wallet {
  @ObjectIdColumn()
  ['_id']: ObjectId;

  @Column()
  userId: ObjectId;

  @Column()
  balance: number;

  @Column()
  transactions: ObjectId[]; // references to Transaction

  @Column()
  createdAt: Date;

  @Column({ nullable: true })
  updatedAt?: Date;
}
