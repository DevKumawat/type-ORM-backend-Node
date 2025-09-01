import { IsArray, IsOptional, IsString } from 'class-validator';

export class UpdateGroupMembersRequest {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  add?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  remove?: string[];
}
