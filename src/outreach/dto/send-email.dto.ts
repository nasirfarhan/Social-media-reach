import { IsEmail, IsString, MaxLength } from "class-validator";

export class SendEmailDto {
  @IsEmail()
  to!: string;

  @IsString()
  @MaxLength(120)
  subject!: string;

  @IsString()
  body!: string;
}
