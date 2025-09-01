import { ObjectId } from 'mongodb';
import { Body, JsonController, Param, Post, Req, UseBefore } from 'routing-controllers';
import { Service } from 'typedi';
import { handleException } from '../../lib/utils/error-handler';
import { InitiateSplitRequestDto } from '../controllers/request/initiate-split-request.dto';
import { SplitRequestResponse } from '../controllers/responses/split-request.response';
import { verifyToken } from '../middlewares/auth.middleware';
import { SplitRequestService } from '../services/split-request.service';
import { UserGroupRequest } from './request/group.request';
import { ApiResponse } from './responses/api.response';

@Service()
@JsonController('/split')
export class SplitRequestController {
  constructor(private readonly splitService: SplitRequestService) {}

  @Post('/initiate/:groupId')
  @UseBefore(verifyToken)
  async initiate(
    @Req() req: Request & { user?: UserGroupRequest },
    @Param('groupId') groupId: string,
    @Body() body: InitiateSplitRequestDto,
  ): Promise<ApiResponse<SplitRequestResponse>> {
    try {
      const split = await this.splitService.initiateSplit(
        new ObjectId(req.user._id),
        new ObjectId(groupId),
        body.amount,
        body.toUpiId,
      );
      return new ApiResponse(200, split, 'Split request created');
    } catch (error: unknown) {
      const { status, message } = handleException(error);
      return new ApiResponse(status, null, null, message);
    }
  }

  @Post('/accept/:splitRequestId')
  @UseBefore(verifyToken)
  async accept(
    @Req() req: Request & { user?: UserGroupRequest },
    @Param('splitRequestId') splitRequestId: string,
  ): Promise<ApiResponse<SplitRequestResponse>> {
    try {
      const split = await this.splitService.acceptSplit(
        new ObjectId(req.user._id),
        new ObjectId(splitRequestId),
      );
      return new ApiResponse(200, split, 'Split accepted');
    } catch (error: unknown) {
      const { status, message } = handleException(error);
      return new ApiResponse(status, null, null, message);
    }
  }

  @Post('/reject/:splitRequestId')
  @UseBefore(verifyToken)
  async reject(
    @Req() req: Request & { user?: UserGroupRequest },
    @Param('splitRequestId') splitRequestId: string,
  ): Promise<ApiResponse<SplitRequestResponse>> {
    try {
      const split = await this.splitService.rejectSplit(
        new ObjectId(req.user._id),
        new ObjectId(splitRequestId),
      );
      return new ApiResponse(200, split, 'Split rejected');
    } catch (error: unknown) {
      const { status, message } = handleException(error);
      return new ApiResponse(status, null, null, message);
    }
  }
}
