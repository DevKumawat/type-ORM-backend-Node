import { ObjectId } from 'mongodb';
import { BeforeInsert, BeforeUpdate, Column, Entity, Index, ObjectIdColumn } from 'typeorm';

@Entity('groups')
@Index(['name', 'createdBy'], { unique: false })
export class Group {
  @ObjectIdColumn()
  ['_id']: ObjectId;

  @Column()
  name: string;

  @Column()
  createdBy: ObjectId; // user who created the group

  @Column()
  members: ObjectId[]; // array of user ids

  @Column()
  createdAt: Date;

  @Column()
  description: string;

  @Column({ nullable: true })
  updatedAt?: Date;

  @BeforeInsert()
  setDefaults() {
    this.createdAt = new Date();
    this.updatedAt = new Date();
    this.members = this.members || [];
  }

  @BeforeUpdate()
  setUpdateDate() {
    this.updatedAt = new Date();
  }
}
