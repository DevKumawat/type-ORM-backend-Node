import { ConflictException, NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { ObjectId } from 'mongodb';
import { Service } from 'typedi';
import { SendMoneyRequest } from '../controllers/request/wallet.request';
import { TransactionResponse } from '../controllers/responses/transaction.response';
import { TransactionStatus } from '../models/transaction.model';
import { transactionRepository } from '../repositories/transaction.repository';
import { userRepository } from '../repositories/user.repository';
import { walletRepository } from '../repositories/wallet.repository';

@Service()
export class WalletService {
  async sendMoney(userId: ObjectId, body: SendMoneyRequest): Promise<TransactionResponse> {
    const sender = await userRepository.findOneBy({ ['_id']: userId });
    if (!sender) {
      throw new NotFoundException('Sender not found');
    }

    const receiver = await userRepository.findOneBy({ upiId: body.toUpiId });
    if (!receiver) {
      throw new NotFoundException('Receiver not found');
    }

    const senderWallet = await walletRepository.findOneBy({ ['_id']: sender.walletId });
    if (!senderWallet) {
      throw new NotFoundException('Sender wallet not found');
    }

    const receiverWallet = await walletRepository.findOneBy({ ['_id']: receiver.walletId });
    if (!receiverWallet) {
      throw new NotFoundException('Receiver wallet not found');
    }

    if (senderWallet.balance < body.amount) {
      throw new ConflictException('Insufficient balance');
    }

    // Update balances
    senderWallet.balance -= body.amount;
    receiverWallet.balance += body.amount;

    // Create transaction
    const transaction = transactionRepository.create({
      from: sender._id,
      to: receiver._id,
      amount: body.amount,
      status: TransactionStatus.SUCCESS,
      timestamp: new Date(),
    });
    await transactionRepository.save(transaction);

    senderWallet.transactions.push(transaction._id);
    receiverWallet.transactions.push(transaction._id);

    await walletRepository.save(senderWallet);
    await walletRepository.save(receiverWallet);

    return plainToInstance(
      TransactionResponse,
      {
        id: transaction._id?.toString(),
        from: transaction.from?.toString(),
        to: transaction.to?.toString(),
        amount: transaction.amount,
        status: transaction.status,
        timestamp: transaction.timestamp,
      },
      { excludeExtraneousValues: true },
    );
  }
}
