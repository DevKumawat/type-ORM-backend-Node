import { Expose } from 'class-transformer';

export class GroupResponse {
  @Expose()
  id!: string;

  @Expose()
  name!: string;

  @Expose()
  description?: string;

  @Expose()
  createdBy!: string;

  @Expose()
  members!: string[];

  @Expose()
  createdAt!: Date;

  @Expose()
  updatedAt!: Date;

  constructor(partial: Partial<GroupResponse>) {
    Object.assign(this, partial);
  }
}
