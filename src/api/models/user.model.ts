import * as bcrypt from 'bcrypt';
import { ObjectId } from 'mongodb';
import { BeforeInsert, BeforeUpdate, Column, Entity, Index, ObjectIdColumn } from 'typeorm';
import { UserRole } from '../enums/user.enum';

@Entity('users')
@Index(['username'], { unique: true })
@Index(['upiId'], { unique: true })
export class User {
  @ObjectIdColumn()
  ['_id']: ObjectId;

  @Column()
  username: string;

  @Column({ nullable: true })
  email?: string | null;

  @Column({
    type: 'enum',
    enum: UserRole,
  })
  role: UserRole;

  @Column({ nullable: true })
  phoneNo?: string;

  @Column()
  password?: string;

  @Column()
  createdAt: Date;

  @Column({ nullable: true })
  updatedAt?: Date;

  @Column()
  upiId: string;

  @Column()
  walletId: ObjectId;

  @BeforeInsert()
  async setDefaults() {
    this.createdAt = new Date();
    this.updatedAt = new Date();
    if (this.password) {
      this.password = await bcrypt.hash(this.password, 10);
    }
  }

  @BeforeUpdate()
  async setUpdateDate() {
    this.updatedAt = new Date();
    if (this.password) {
      const rounds = 10;
      const isAlreadyHashed = /^\$2[aby]\$/.test(this.password);
      if (!isAlreadyHashed) {
        this.password = await bcrypt.hash(this.password, rounds);
      }
    }
  }
}
