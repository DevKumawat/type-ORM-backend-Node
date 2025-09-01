import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateGroupRequest {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString({ each: true })
  @IsOptional()
  members?: string[]; // array of userIds
}

export class UserGroupRequest {
  @IsString()
  @IsNotEmpty()
  ['_id']: string;
}
export class UpdateGroupRequest {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;
}
