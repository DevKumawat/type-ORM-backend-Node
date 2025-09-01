import { ObjectId } from 'mongodb';
import { Column, Entity, ObjectIdColumn } from 'typeorm';

export enum SplitStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  REJECTED = 'rejected',
  INITIATOR_PAID = 'initiator_paid',
}

@Entity('split_requests')
export class SplitRequest {
  @ObjectIdColumn()
  ['_id']: ObjectId;

  @Column()
  groupId: ObjectId;

  @Column()
  initiator: ObjectId;

  @Column()
  amount: number;

  @Column()
  members: ObjectId[];

  @Column()
  accepted: ObjectId[];

  @Column()
  rejected: ObjectId[];

  @Column()
  status: SplitStatus;

  @Column()
  createdAt: Date;

  @Column()
  toUpiId: string;

  @Column()
  recipientId: ObjectId;
}
