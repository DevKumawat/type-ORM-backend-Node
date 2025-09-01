import { Expose } from 'class-transformer';

export class SplitResponse {
  @Expose()
  id: string;

  @Expose()
  groupId: string;

  @Expose()
  createdBy: string;

  @Expose()
  amount: number;

  @Expose()
  toUpiId: string;

  @Expose()
  status: 'pending' | 'accepted' | 'rejected';

  @Expose()
  createdAt: Date;

  @Expose()
  updatedAt: Date;

  // Add more fields as needed

  constructor(partial: Partial<SplitResponse>) {
    Object.assign(this, partial);
  }
}
