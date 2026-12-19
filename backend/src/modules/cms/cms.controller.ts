import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PublishStatus } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { PaginationQueryDto, resolvePagination } from '../../common/dto/pagination.dto';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../rbac/audit.service';
import { CurrentUser, Public, RequirePermissions, Roles } from '../rbac/rbac.decorators';
import type { AuthenticatedUser } from '../rbac/rbac.types';

class CreateArticleDto {
  @IsString()
  slug!: string;

  @IsString()
  category!: string;

  @IsString()
  title!: string;

  @IsString()
  excerpt!: string;

  @IsString()
  body!: string;

  @IsOptional()
  @IsEnum(PublishStatus)
  status?: PublishStatus;
}

class CreateProductDto {
  @IsString()
  divisionId!: string;

  @IsString()
  slug!: string;

  @IsString()
  name!: string;

  @IsString()
  subtitle!: string;

  @IsString()
  description!: string;

  @IsInt()
  @Min(0)
  priceCents!: number;
}

@ApiTags('CMS')
@Controller('cms')
export class CmsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  @Public()
  @Get('divisions')
  listDivisions() {
    return this.prisma.division.findMany({
      orderBy: { sortOrder: 'asc' },
      take: 50,
    });
  }

  @Public()
  @Get('services')
  listServices(@Query() query?: PaginationQueryDto) {
    const { skip, take } = resolvePagination(query);
    return this.prisma.service.findMany({
      where: { status: 'PUBLISHED' },
      include: { division: true },
      orderBy: { sortOrder: 'asc' },
      skip,
      take,
    });
  }

  @Public()
  @Get('products')
  listPublicProducts(@Query() query?: PaginationQueryDto) {
    const { skip, take } = resolvePagination(query);
    return this.prisma.product.findMany({
      where: { status: 'PUBLISHED' },
      include: { division: true, plans: true },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    });
  }

  @Public()
  @Get('articles')
  listPublicArticles(@Query() query?: PaginationQueryDto) {
    const { skip, take } = resolvePagination(query);
    return this.prisma.article.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { publishedAt: 'desc' },
      skip,
      take,
    });
  }

  @Public()
  @Get('faqs')
  listFaqs(@Query() query?: PaginationQueryDto) {
    const { skip, take } = resolvePagination(query);
    return this.prisma.faq.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { sortOrder: 'asc' },
      skip,
      take,
    });
  }

  @Roles('content-manager', 'administrator')
  @RequirePermissions('cms:manage')
  @Post('articles')
  async createArticle(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateArticleDto
  ) {
    const status = dto.status ?? 'DRAFT';
    const article = await this.prisma.article.create({
      data: {
        slug: dto.slug,
        category: dto.category,
        title: dto.title,
        excerpt: dto.excerpt,
        body: dto.body,
        status,
        publishedAt: status === 'PUBLISHED' ? new Date() : null,
      },
    });
    await this.audit.log({
      actorId: actor.id,
      action: 'CMS_CREATE_ARTICLE',
      targetType: 'Article',
      targetId: article.id,
    });
    return article;
  }

  @Roles('content-manager', 'administrator')
  @RequirePermissions('cms:manage')
  @Patch('articles/:id/publish')
  async publishArticle(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string
  ) {
    const article = await this.prisma.article.update({
      where: { id },
      data: { status: 'PUBLISHED', publishedAt: new Date() },
    });
    await this.audit.log({
      actorId: actor.id,
      action: 'CMS_PUBLISH_ARTICLE',
      targetType: 'Article',
      targetId: id,
    });
    return article;
  }

  @Roles('administrator')
  @RequirePermissions('products:manage')
  @Post('products')
  async createProduct(
    @CurrentUser() actor: AuthenticatedUser,
    @Body() dto: CreateProductDto
  ) {
    const product = await this.prisma.product.create({
      data: { ...dto, status: 'DRAFT' },
    });
    await this.audit.log({
      actorId: actor.id,
      action: 'CMS_CREATE_PRODUCT',
      targetType: 'Product',
      targetId: product.id,
    });
    return product;
  }
}
