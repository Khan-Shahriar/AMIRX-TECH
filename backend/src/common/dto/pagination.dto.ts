import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export const DEFAULT_PAGE_SIZE = 50;
export const MAX_PAGE_SIZE = 100;

export class PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE_SIZE)
  limit?: number;
}

export function resolvePagination(query?: PaginationQueryDto): {
  skip: number;
  take: number;
} {
  const page = Math.max(1, query?.page ?? 1);
  const take = Math.min(MAX_PAGE_SIZE, Math.max(1, query?.limit ?? DEFAULT_PAGE_SIZE));
  return {
    skip: (page - 1) * take,
    take,
  };
}
