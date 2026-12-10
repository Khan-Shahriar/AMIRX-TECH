import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../rbac/audit.service';
import { CurrentUser, Public, Roles } from '../rbac/rbac.decorators';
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
  @IsString()
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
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
    return this.prisma.division.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  @Public()
  @Get('services')
  listServices() {
    return this.prisma.service.findMany({
      where: { status: 'PUBLISHED' },
      include: { division: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  @Public()
  @Get('products')
  listPublicProducts() {
    return this.prisma.product.findMany({
      where: { status: 'PUBLISHED' },
      include: { division: true, plans: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Public()
  @Get('articles')
  listPublicArticles() {
    return this.prisma.article.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { publishedAt: 'desc' },
    });
  }

  @Public()
  @Get('faqs')
  listFaqs() {
    return this.prisma.faq.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { sortOrder: 'asc' },
    });
  }

  @Roles('content-manager', 'administrator')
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
