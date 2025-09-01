import { Request } from 'express';
import {
  Body,
  Delete,
  Get,
  JsonController,
  Param,
  Patch,
  Post,
  Req,
  UseBefore,
} from 'routing-controllers';
import { Service } from 'typedi';
import { handleException } from '../../lib/utils/error-handler';
import { UpdateGroupMembersRequest } from '../controllers/request/update-group-members.request';
import { verifyToken } from '../middlewares/auth.middleware';
import { GroupService } from '../services/group.service';
import { CreateGroupRequest, UpdateGroupRequest, UserGroupRequest } from './request/group.request';
import { ApiResponse } from './responses/api.response';
import { GroupResponse } from './responses/group.response';

@Service()
@JsonController('/group')
export class GroupController {
  constructor(private readonly groupService: GroupService) {}

  @Post('/create')
  @UseBefore(verifyToken)
  async createGroup(
    @Body() body: CreateGroupRequest,
    @Req() req: Request & { user?: UserGroupRequest },
  ): Promise<ApiResponse<GroupResponse>> {
    try {
      const group = await this.groupService.createGroup(body, req.user?._id);
      return new ApiResponse(200, group, 'Group created successfully');
    } catch (error: unknown) {
      const { status, message } = handleException(error);
      return new ApiResponse(status, null, null, message);
    }
  }

  @Get('/')
  @UseBefore(verifyToken)
  async getMyGroups(
    @Req() req: Request & { user?: UserGroupRequest },
  ): Promise<ApiResponse<GroupResponse[]>> {
    try {
      const userId = req.user?._id;
      if (!userId) {
        return new ApiResponse(401, null, null, 'Unauthorized');
      }
      const groups = await this.groupService.getGroupsByUser(userId);
      return new ApiResponse(200, groups, 'Groups fetched successfully');
    } catch (error: unknown) {
      const { status, message } = handleException(error);
      return new ApiResponse(status, null, null, message);
    }
  }

  @Get('/:id')
  async getGroupById(@Param('id') id: string): Promise<ApiResponse<GroupResponse>> {
    try {
      const group = await this.groupService.getGroupById(id);
      return new ApiResponse(200, group, 'Group fetched successfully');
    } catch (error: unknown) {
      const { status, message } = handleException(error);
      return new ApiResponse(status, null, null, message);
    }
  }

  @Get('/user/:userId')
  async getGroupsByUser(@Param('userId') userId: string): Promise<ApiResponse<GroupResponse[]>> {
    try {
      const groups = await this.groupService.getGroupsByUser(userId);
      return new ApiResponse(200, groups, 'Groups fetched successfully');
    } catch (error: unknown) {
      const { status, message } = handleException(error);
      return new ApiResponse(status, null, null, message);
    }
  }

  @Delete('/:id')
  @UseBefore(verifyToken)
  async deleteGroup(
    @Param('id') id: string,
    @Req() req: Request & { user?: UserGroupRequest },
  ): Promise<ApiResponse<null>> {
    try {
      const userId = req.user?._id;
      if (!userId) {
        return new ApiResponse(401, null, null, 'Unauthorized');
      }
      await this.groupService.deleteGroup(id, userId);
      return new ApiResponse(200, null, 'Group deleted successfully');
    } catch (error: unknown) {
      const { status, message } = handleException(error);
      return new ApiResponse(status, null, null, message);
    }
  }

  @Patch('/:id/leave')
  @UseBefore(verifyToken)
  async leaveGroup(
    @Param('id') id: string,
    @Req() req: Request & { user?: UserGroupRequest },
  ): Promise<ApiResponse<null>> {
    try {
      const userId = req.user?._id;
      await this.groupService.leaveGroup(id, userId);
      return new ApiResponse(200, null, 'Left group successfully');
    } catch (error: unknown) {
      const { status, message } = handleException(error);
      return new ApiResponse(status, null, null, message);
    }
  }

  @Patch('/:id')
  @UseBefore(verifyToken)
  async updateGroup(
    @Param('id') id: string,
    @Body() body: UpdateGroupRequest,
    @Req() req: Request & { user?: UserGroupRequest },
  ): Promise<ApiResponse<GroupResponse>> {
    try {
      const userId = req.user?._id;
      if (!userId) {
        return new ApiResponse(401, null, null, 'Unauthorized');
      }
      const group = await this.groupService.updateGroupInfo(id, userId, body);
      return new ApiResponse(200, group, 'Group updated successfully');
    } catch (error: unknown) {
      const { status, message } = handleException(error);
      return new ApiResponse(status, null, null, message);
    }
  }

  @Patch('/:id/members')
  @UseBefore(verifyToken)
  async updateGroupMembers(
    @Param('id') id: string,
    @Body() body: UpdateGroupMembersRequest,
    @Req() req: Request & { user?: UserGroupRequest },
  ): Promise<ApiResponse<GroupResponse>> {
    try {
      const userId = req.user?._id;
      if (!userId) {
        return new ApiResponse(401, null, null, 'Unauthorized');
      }
      const group = await this.groupService.updateGroupMembers(id, userId, body.add, body.remove);
      return new ApiResponse(200, group, 'Group members updated successfully');
    } catch (error: unknown) {
      const { status, message } = handleException(error);
      return new ApiResponse(status, null, null, message);
    }
  }
}
