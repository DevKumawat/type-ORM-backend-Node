import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class InitiateSplitRequestDto {
  @IsNotEmpty()
  @IsNumber()
  amount: number;

  @IsNotEmpty()
  @IsString()
  toUpiId: string;
}
