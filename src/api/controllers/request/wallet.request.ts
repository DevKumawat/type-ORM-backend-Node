import { IsNotEmpty, IsNumber, IsString, Min } from 'class-validator';

export class SendMoneyRequest {
  @IsNotEmpty()
  @IsString()
  toUpiId: string;

  @IsNotEmpty()
  @IsNumber()
  @Min(1)
  amount: number;
}
