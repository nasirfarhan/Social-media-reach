import { ArrayMaxSize, ArrayMinSize, IsArray, IsEmail, IsIn, IsInt, IsOptional, IsString, Max, Min, ValidateNested } from "class-validator";
import { Type } from "class-transformer";

export class BrandProfileDto {
  @IsString()
  @IsIn(["education", "beauty", "finance", "lifestyle", "d2c", "saas", "other"])
  category!: "education" | "beauty" | "finance" | "lifestyle" | "d2c" | "saas" | "other";

  @IsString()
  offering!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(12)
  @IsString({ each: true })
  keywords!: string[];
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
}
