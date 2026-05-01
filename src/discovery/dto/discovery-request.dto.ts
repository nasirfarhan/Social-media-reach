import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsEmail, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from "class-validator";
import { Type } from "class-transformer";

export class EmailRecipientDto {
  @IsString()
  @MaxLength(64)
  handle!: string;

  @IsEmail()
  email!: string;
}

export class BrandProfileDto {
  @IsString()
  @IsIn(["education", "beauty", "finance", "lifestyle", "d2c", "saas", "other"])
  category!: "education" | "beauty" | "finance" | "lifestyle" | "d2c" | "saas" | "other";

  @IsOptional()
  @IsString()
  @MaxLength(120)
  offering?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  keywords?: string[];
}

export class DiscoveryRequestDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @IsString({ each: true })
  keywords!: string[];

  @IsOptional()
  @IsArray()
  @IsIn(["youtube", "instagram", "twitter"], { each: true })
  platforms?: Array<"youtube" | "instagram" | "twitter">;

  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(200)
  limit?: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => BrandProfileDto)
  brand?: BrandProfileDto;

  @IsOptional()
  @IsBoolean()
  sendEmail?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EmailRecipientDto)
  emailRecipients?: EmailRecipientDto[];
}
