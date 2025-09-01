import { ObjectId } from 'mongodb';
import { Body, JsonController, Post, Req, UseBefore } from 'routing-controllers';
import { Service } from 'typedi';
import { handleException } from '../../lib/utils/error-handler';
import { verifyToken } from '../middlewares/auth.middleware';
import { WalletService } from '../services/wallet.service';
import { UserGroupRequest } from './request/group.request';
import { SendMoneyRequest } from './request/wallet.request';
import { ApiResponse } from './responses/api.response';
import { TransactionResponse } from './responses/transaction.response';

type AuthenticatedRequest = Request & { user: UserGroupRequest };

@Service()
@JsonController('/wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Post('/send')
  @UseBefore(verifyToken)
  async sendMoney(
    @Req() req: AuthenticatedRequest,
    @Body() body: SendMoneyRequest,
  ): Promise<ApiResponse<TransactionResponse>> {
    try {
      const transaction = await this.walletService.sendMoney(new ObjectId(req.user._id), body);
      return new ApiResponse(200, transaction, 'Money sent successfully');
    } catch (error: unknown) {
      const { status, message } = handleException(error);
      return new ApiResponse(status, null, null, message);
    }
  }

  //   @Get('/me')
  //   @UseBefore(verifyToken)
  //   async getMyWallet(@Req() req: AuthenticatedRequest): Promise<ApiResponse<WalletResponse>> {
  //     try {
  //       const wallet = await this.walletService.getWalletByUserId(new ObjectId(req.user._id));
  //       if (!wallet) {
  //         return new ApiResponse(404, null, null, 'Wallet not found');
  //       }
  //       return new ApiResponse(200, wallet, 'Wallet fetched');
  //     } catch (error: unknown) {
  //       const { status, message } = handleException(error);
  //       return new ApiResponse(status, null, null, message);
  //     }
  //   }

  //   @Get('/transactions')
  //   @UseBefore(verifyToken)
  //   async getMyTransactions(
  //     @Req() req: AuthenticatedRequest,
  //   ): Promise<ApiResponse<TransactionResponse[]>> {
  //     try {
  //       const wallet = await this.walletService.getWalletByUserId(new ObjectId(req.user._id));
  //       if (!wallet) {
  //         return new ApiResponse(404, null, null, 'Wallet not found');
  //       }
  //       const transactions = await this.walletService.getTransactionsByWallet(
  //         new ObjectId(wallet.id),
  //       );
  //       return new ApiResponse(200, transactions, 'Transactions fetched');
  //     } catch (error: unknown) {
  //       const { status, message } = handleException(error);
  //       return new ApiResponse(status, null, null, message);
  //     }
  //   }
}
