import { ConflictException, NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { ObjectId } from 'mongodb';
import { Service } from 'typedi';
import { CreateGroupRequest, UpdateGroupRequest } from '../controllers/request/group.request';
import { GroupMemberResponse } from '../controllers/responses/group-member.response';
import { GroupResponse } from '../controllers/responses/group.response';
import { Group } from '../models/group.model';
import { groupRepository } from '../repositories/group.repository';
import { userRepository } from '../repositories/user.repository';

@Service()
export class GroupService {
  constructor() {}

  public async createGroup(
    body: CreateGroupRequest,
    userId: string, // ✅ logged-in user ID injected from controller
  ): Promise<GroupResponse> {
    const existingGroup = await groupRepository.findOne({ where: { name: body.name } });
    if (existingGroup) {
      throw new ConflictException('Group with this name already exists');
    }

    const members: string[] = Array.isArray(body.members) ? body.members.filter(Boolean) : [];
    if (!members.includes(userId)) {
      members.push(userId);
    }

    const users = await userRepository.find({
      where: { ['_id']: { $in: members.map(id => new ObjectId(id)) } },
    });
    const validMemberIds = users.map(u => u._id.toString());

    const groupToInsert = groupRepository.create({
      name: body.name,
      createdBy: new ObjectId(userId),
      members: validMemberIds.map(id => new ObjectId(id)),
      createdAt: new Date(),
      updatedAt: new Date(),
      description: body.description,
    });

    const group = await groupRepository.save(groupToInsert);

    return plainToInstance(
      GroupResponse,
      {
        ...group,
        id: group._id?.toString?.(),
        createdBy: group.createdBy?.toString?.(),
        members: (group.members || []).map((m: ObjectId) => m.toString()),
      },
      {
        excludeExtraneousValues: true,
      },
    );
  }

  public async getGroupById(groupId: string): Promise<GroupResponse> {
    const group = await groupRepository.findOne({ where: { ['_id']: new ObjectId(groupId) } });
    if (!group) {
      throw new NotFoundException('Group not found');
    }
    const memberIds = (group.members || []).map((m: ObjectId) => m.toString());
    const members = await this.populateMembers(memberIds);

    return plainToInstance(
      GroupResponse,
      {
        ...group,
        id: group._id?.toString?.(),
        createdBy: group.createdBy?.toString?.(),
        members, // now an array of user objects
      },
      { excludeExtraneousValues: true },
    );
  }

  public async getGroupsByUser(userId: string): Promise<GroupResponse[]> {
    const groups = await groupRepository.find({
      where: { members: { $in: [new ObjectId(userId)] } },
    });

    return groups.map((g: Group) =>
      plainToInstance(
        GroupResponse,
        {
          ...g,
          id: g._id?.toString?.(),
          createdBy: g.createdBy?.toString?.(),
          members: (g.members || []).map((m: ObjectId) => m.toString()),
        },
        { excludeExtraneousValues: true },
      ),
    );
  }

  public async deleteGroup(groupId: string, userId: string): Promise<void> {
    const group = await groupRepository.findOne({ where: { ['_id']: new ObjectId(groupId) } });
    if (!group) {
      throw new NotFoundException('Group not found');
    }
    // Always compare as strings
    if (group.createdBy.toString() !== userId.toString()) {
      throw new ConflictException('Only the creator can delete this group');
    }
    await groupRepository.deleteOne({ ['_id']: new ObjectId(groupId) });
  }

  public async leaveGroup(groupId: string, userId: string): Promise<void> {
    const group = await groupRepository.findOne({ where: { ['_id']: new ObjectId(groupId) } });
    if (!group) {
      throw new NotFoundException('Group not found');
    }

    // If user is not a member, do nothing or throw
    const isMember = group.members.some((m: ObjectId) => m.toString() === userId.toString());
    if (!isMember) {
      throw new ConflictException('You are not a member of this group');
    }

    // If creator leaves, delete the group
    if (group.createdBy.toString() === userId.toString()) {
      await groupRepository.deleteOne({ ['_id']: new ObjectId(groupId) });
      return;
    }

    // Remove user from members
    const updatedMembers = group.members.filter(
      (m: ObjectId) => m.toString() !== userId.toString(),
    );
    await groupRepository.updateOne(
      { ['_id']: new ObjectId(groupId) },
      { $set: { members: updatedMembers, updatedAt: new Date() } },
    );
  }

  public async updateGroupInfo(
    groupId: string,
    userId: string,
    body: UpdateGroupRequest,
  ): Promise<GroupResponse> {
    const group = await groupRepository.findOne({ where: { ['_id']: new ObjectId(groupId) } });
    if (!group) {
      throw new NotFoundException('Group not found');
    }
    if (group.createdBy.toString() !== userId.toString()) {
      throw new ConflictException('Only the creator can update this group');
    }

    const updateFields: Record<string, unknown> = {};
    if (body.name) {
      updateFields.name = body.name;
    }
    if (body.description) {
      updateFields.description = body.description;
    }
    updateFields.updatedAt = new Date();

    await groupRepository.updateOne({ ['_id']: new ObjectId(groupId) }, { $set: updateFields });

    const updatedGroup = await groupRepository.findOne({
      where: { ['_id']: new ObjectId(groupId) },
    });
    return plainToInstance(
      GroupResponse,
      {
        ...updatedGroup,
        id: updatedGroup._id?.toString?.(),
        createdBy: updatedGroup.createdBy?.toString?.(),
        members: (updatedGroup.members || []).map((m: ObjectId) => m.toString()),
      },
      { excludeExtraneousValues: true },
    );
  }

  public async updateGroupMembers(
    groupId: string,
    userId: string,
    add?: string[],
    remove?: string[],
  ): Promise<GroupResponse> {
    const group = await groupRepository.findOne({ where: { ['_id']: new ObjectId(groupId) } });
    if (!group) {
      throw new NotFoundException('Group not found');
    }
    if (group.createdBy.toString() !== userId.toString()) {
      throw new ConflictException('Only the creator can update members');
    }

    let members = (group.members || []).map((m: ObjectId) => m.toString());

    // Add members (prevent duplicates)
    if (Array.isArray(add) && add.length > 0) {
      // Validate users exist
      const users = await userRepository.find({
        where: { ['_id']: { $in: add.map(id => new ObjectId(id)) } },
      });
      const validAdd = users.map(u => u._id.toString());
      members = Array.from(new Set([...members, ...validAdd]));
    }

    // Remove members
    if (Array.isArray(remove) && remove.length > 0) {
      members = members.filter(m => !remove.includes(m));
    }

    // Always keep creator as member
    if (!members.includes(group.createdBy.toString())) {
      members.push(group.createdBy.toString());
    }

    await groupRepository.updateOne(
      { ['_id']: new ObjectId(groupId) },
      { $set: { members: members.map(id => new ObjectId(id)), updatedAt: new Date() } },
    );

    const updatedGroup = await groupRepository.findOne({
      where: { ['_id']: new ObjectId(groupId) },
    });
    return plainToInstance(
      GroupResponse,
      {
        ...updatedGroup,
        id: updatedGroup._id?.toString?.(),
        createdBy: updatedGroup.createdBy?.toString?.(),
        members: (updatedGroup.members || []).map((m: ObjectId) => m.toString()),
      },
      { excludeExtraneousValues: true },
    );
  }

  private async populateMembers(memberIds: string[]): Promise<GroupMemberResponse[]> {
    const users = await userRepository.find({
      where: { ['_id']: { $in: memberIds.map(id => new ObjectId(id)) } },
    });
    return users.map(u => ({
      id: u._id.toString(),
      username: u.username,
      email: u.email,
      // add other fields as needed
    }));
  }
}
