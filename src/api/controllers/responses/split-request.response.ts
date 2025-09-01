import { Expose } from 'class-transformer';

export class SplitRequestResponse {
  @Expose()
  id!: string;

  @Expose()
  groupId!: string;

  @Expose()
  initiator!: string;

  @Expose()
  amount!: number;

  @Expose()
  members!: string[];

  @Expose()
  accepted!: string[];

  @Expose()
  rejected!: string[];

  @Expose()
  status!: string;

  @Expose()
  createdAt!: Date;

  @Expose()
  toUpiId!: string;

  @Expose()
  recipientId!: string;

  constructor(partial: Partial<SplitRequestResponse>) {
    Object.assign(this, partial);
  }
}
