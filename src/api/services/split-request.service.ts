import { ConflictException, NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { ObjectId } from 'mongodb';
import { Service } from 'typedi';
import { SplitRequestResponse } from '../controllers/responses/split-request.response';
import { SplitStatus } from '../models/split-request.model';
import { TransactionStatus } from '../models/transaction.model';
import { groupRepository } from '../repositories/group.repository';
import { splitRequestRepository } from '../repositories/split-request.repository';
import { transactionRepository } from '../repositories/transaction.repository';
import { userRepository } from '../repositories/user.repository';
import { walletRepository } from '../repositories/wallet.repository';

@Service()
export class SplitRequestService {
  async initiateSplit(
    initiatorId: ObjectId,
    groupId: ObjectId,
    amount: number,
    toUpiId: string,
  ): Promise<SplitRequestResponse> {
    const group = await groupRepository.findOneBy({ ['_id']: groupId });
    if (!group) {
      throw new NotFoundException('Group not found');
    }
    if (!group.members.some(id => id.equals(initiatorId))) {
      throw new ConflictException('Initiator must be a group member');
    }

    const recipient = await userRepository.findOneBy({ upiId: toUpiId });
    if (!recipient) {
      throw new NotFoundException('Recipient not found');
    }

    const members = group.members;
    if (members.length === 0) {
      throw new ConflictException('No members to split with');
    }

    const share = amount / members.length;
    const initiatorWallet = await walletRepository.findOneBy({ userId: initiatorId });
    if (!initiatorWallet || initiatorWallet.balance < share) {
      throw new ConflictException('Initiator must have sufficient balance to initiate split');
    }

    const splitRequest = splitRequestRepository.create({
      groupId,
      initiator: initiatorId,
      amount,
      members,
      accepted: [initiatorId],
      rejected: [],
      status: SplitStatus.PENDING,
      createdAt: new Date(),
      toUpiId,
      recipientId: recipient._id,
    });
    const saved = await splitRequestRepository.save(splitRequest);

    return plainToInstance(
      SplitRequestResponse,
      {
        id: saved._id?.toString(),
        groupId: saved.groupId?.toString(),
        initiator: saved.initiator?.toString(),
        amount: saved.amount,
        members: (saved.members || []).map((m: ObjectId) => m.toString()),
        accepted: (saved.accepted || []).map((m: ObjectId) => m.toString()),
        rejected: (saved.rejected || []).map((m: ObjectId) => m.toString()),
        status: saved.status,
        createdAt: saved.createdAt,
        toUpiId: saved.toUpiId,
        recipientId: saved.recipientId?.toString(),
      },
      { excludeExtraneousValues: true },
    );
  }

  async acceptSplit(userId: ObjectId, splitRequestId: ObjectId): Promise<SplitRequestResponse> {
    const splitRequest = await splitRequestRepository.findOneBy({ ['_id']: splitRequestId });
    if (!splitRequest) {
      throw new NotFoundException('Split request not found');
    }
    if (!splitRequest.members.some(id => id.equals(userId))) {
      throw new ConflictException('Not a participant');
    }
    if (splitRequest.accepted.some(id => id.equals(userId))) {
      throw new ConflictException('Already accepted');
    }
    if (splitRequest.rejected.some(id => id.equals(userId))) {
      throw new ConflictException('Already rejected');
    }
    if (splitRequest.status !== SplitStatus.PENDING) {
      throw new ConflictException('Split request is not pending');
    }

    splitRequest.accepted.push(userId);

    if (splitRequest.accepted.length === splitRequest.members.length) {
      const share = splitRequest.amount / splitRequest.members.length;
      const recipientWallet = await walletRepository.findOneBy({
        userId: splitRequest.recipientId,
      });
      if (!recipientWallet) {
        throw new NotFoundException('Recipient wallet not found');
      }

      let totalPaid = 0;
      for (const memberId of splitRequest.members) {
        const payerWallet = await walletRepository.findOneBy({ userId: memberId });
        if (!payerWallet) {
          continue;
        }
        if (payerWallet.balance < share) {
          throw new ConflictException('A member has insufficient balance');
        }

        payerWallet.balance -= share;
        payerWallet.updatedAt = new Date();
        totalPaid += share;

        const transaction = transactionRepository.create({
          from: memberId,
          to: splitRequest.recipientId,
          amount: share,
          status: TransactionStatus.SUCCESS,
          timestamp: new Date(),
          splitRequestId: splitRequest._id,
        });
        await transactionRepository.save(transaction);

        payerWallet.transactions.push(transaction._id);
        await walletRepository.save(payerWallet);
      }

      recipientWallet.balance += totalPaid;
      recipientWallet.updatedAt = new Date();
      await walletRepository.save(recipientWallet);

      splitRequest.status = SplitStatus.ACCEPTED;
    }

    const saved = await splitRequestRepository.save(splitRequest);

    return plainToInstance(
      SplitRequestResponse,
      {
        id: saved._id?.toString(),
        groupId: saved.groupId?.toString(),
        initiator: saved.initiator?.toString(),
        amount: saved.amount,
        members: (saved.members || []).map((m: ObjectId) => m.toString()),
        accepted: (saved.accepted || []).map((m: ObjectId) => m.toString()),
        rejected: (saved.rejected || []).map((m: ObjectId) => m.toString()),
        status: saved.status,
        createdAt: saved.createdAt,
        toUpiId: saved.toUpiId,
        recipientId: saved.recipientId?.toString(),
      },
      { excludeExtraneousValues: true },
    );
  }

  async rejectSplit(userId: ObjectId, splitRequestId: ObjectId): Promise<SplitRequestResponse> {
    const splitRequest = await splitRequestRepository.findOneBy({ ['_id']: splitRequestId });
    if (!splitRequest) {
      throw new NotFoundException('Split request not found');
    }
    if (!splitRequest.members.some(id => id.equals(userId))) {
      throw new ConflictException('Not a participant');
    }
    if (splitRequest.accepted.some(id => id.equals(userId))) {
      throw new ConflictException('Already accepted');
    }
    if (splitRequest.rejected.some(id => id.equals(userId))) {
      throw new ConflictException('Already rejected');
    }
    if (splitRequest.status !== SplitStatus.PENDING) {
      throw new ConflictException('Split request is not pending');
    }

    splitRequest.rejected.push(userId);

    if (splitRequest.rejected.length > 0) {
      const initiatorWallet = await walletRepository.findOneBy({ userId: splitRequest.initiator });
      if (!initiatorWallet) {
        throw new NotFoundException('Initiator wallet not found');
      }
      if (initiatorWallet.balance < splitRequest.amount) {
        throw new ConflictException('Initiator has insufficient balance');
      }

      // Deduct from initiator
      initiatorWallet.balance -= splitRequest.amount;
      initiatorWallet.updatedAt = new Date();
      await walletRepository.save(initiatorWallet);

      // Credit recipient
      const recipientWallet = await walletRepository.findOneBy({
        userId: splitRequest.recipientId,
      });
      if (!recipientWallet) {
        throw new NotFoundException('Recipient wallet not found');
      }
      recipientWallet.balance += splitRequest.amount;
      recipientWallet.updatedAt = new Date();
      await walletRepository.save(recipientWallet);

      // Create transaction
      const transaction = transactionRepository.create({
        from: splitRequest.initiator,
        to: splitRequest.recipientId, // <-- credit recipient
        amount: splitRequest.amount,
        status: TransactionStatus.INITIATOR_PAID,
        timestamp: new Date(),
        splitRequestId: splitRequest._id,
      });
      await transactionRepository.save(transaction);

      initiatorWallet.transactions.push(transaction._id);
      await walletRepository.save(initiatorWallet);

      recipientWallet.transactions.push(transaction._id);
      await walletRepository.save(recipientWallet);

      splitRequest.status = SplitStatus.INITIATOR_PAID;
    }

    const saved = await splitRequestRepository.save(splitRequest);

    return plainToInstance(
      SplitRequestResponse,
      {
        id: saved._id?.toString(),
        groupId: saved.groupId?.toString(),
        initiator: saved.initiator?.toString(),
        amount: saved.amount,
        members: (saved.members || []).map((m: ObjectId) => m.toString()),
        accepted: (saved.accepted || []).map((m: ObjectId) => m.toString()),
        rejected: (saved.rejected || []).map((m: ObjectId) => m.toString()),
        status: saved.status,
        createdAt: saved.createdAt,
        toUpiId: saved.toUpiId,
        recipientId: saved.recipientId?.toString(),
      },
      { excludeExtraneousValues: true },
    );
  }
}
