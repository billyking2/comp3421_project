import type { PoolClient } from 'pg';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface BookInput {
  title: string;
  author: string;
  price: number;
  stockQuantity: number;
  description: string;
  categories: string[];
}

export const BOOK_IMAGE_DIRECTORY = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../frontend/public/images',
);

export function getBookImagePath(bookId: number, extension: string): string {
  return resolve(BOOK_IMAGE_DIRECTORY, `${bookId}-primary${extension}`);
}

function isValidCategoryName(category: unknown): category is string {
  return (
    typeof category === 'string' &&
    category.trim().length > 0 &&
    category.length <= 100
  );
}

export function parseBookInput(input: unknown): BookInput | null {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return null;
  }

  const body = input as Record<string, unknown>;
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const author = typeof body.author === 'string' ? body.author.trim() : '';
  const description =
    typeof body.description === 'string' ? body.description.trim() : '';
  const price = body.price;
  const stockQuantity = body.stock_quantity;
  const categories = body.categories;
  const categoryNames = Array.isArray(categories)
    ? categories.filter(isValidCategoryName)
    : [];

  if (
    !title ||
    title.length > 255 ||
    !author ||
    author.length > 255 ||
    typeof price !== 'number' ||
    !Number.isFinite(price) ||
    price < 0 ||
    price > 99_999_999.99 ||
    typeof stockQuantity !== 'number' ||
    !Number.isSafeInteger(stockQuantity) ||
    stockQuantity < 0 ||
    stockQuantity > 1_000_000 ||
    (body.description !== undefined && typeof body.description !== 'string') ||
    description.length > 10000 ||
    !Array.isArray(categories) ||
    categories.length > 20 ||
    categories.length !== categoryNames.length
  ) {
    return null;
  }

  return {
    title,
    author,
    price,
    stockQuantity,
    description,
    categories: [...new Set(categoryNames.map((category) => category.trim()))],
  };
}

export async function resolveBookCategoryIds(
  client: PoolClient,
  categoryNames: string[],
): Promise<number[] | null> {
  const result = await client.query<{ category_id: number }>(
    `SELECT category_id
     FROM categories
     WHERE name = ANY($1::text[])`,
    [categoryNames],
  );

  if (result.rows.length !== categoryNames.length) {
    return null;
  }

  return result.rows.map((category) => category.category_id);
}

export async function linkBookCategories(
  client: PoolClient,
  bookId: number,
  categoryIds: number[],
): Promise<void> {
  for (const categoryId of categoryIds) {
    await client.query(
      `INSERT INTO book_categories (book_id, category_id)
       VALUES ($1, $2)`,
      [bookId, categoryId],
    );
  }
}
