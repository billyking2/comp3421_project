import { Router, Request, Response } from 'express';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import pool from '../config/db';
import { requireAdmin, requireAuth } from '../controllers/requireAuth';

const router = Router();
const MAX_IMAGE_BYTES = 7 * 1024 * 1024;
const IMAGE_DIRECTORY = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../../frontend/public/images',
);
const IMAGE_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/jpg': '.jpg',
};
const MAX_BASE64_LENGTH = Math.ceil(MAX_IMAGE_BYTES / 3) * 4;
const IMAGE_DATA_URL_PATTERN =
  /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/]+={0,2})$/;

router.post(
  '/createCategory',
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as Record<string, unknown> | null;
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const description =
      typeof body?.description === 'string' ? body.description.trim() : '';

    if (
      !name ||
      name.length > 100 ||
      (body?.description !== undefined && typeof body.description !== 'string') ||
      description.length > 2000
    ) {
      res.status(400).json({ error: 'Provide a category name and a valid description' });
      return;
    }

    try {
      await pool.query(
        `INSERT INTO categories (name, description)
         VALUES ($1, $2)`,
        [name, description || null],
      );
      res.status(201).json({ name });
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
        res.status(409).json({ error: 'A category with this name already exists' });
        return;
      }

      console.error('Category creation failed:', error);
      res.status(500).json({ error: 'Failed to create category' });
    }
  },
);

router.post(
  '/createBook',
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as Record<string, unknown> | null;
    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    const author = typeof body?.author === 'string' ? body.author.trim() : '';
    const description =
      typeof body?.description === 'string' ? body.description.trim() : '';
    const price = body?.price;
    const stockQuantity = body?.stock_quantity;
    const categoryNames = body?.categories;
    const imageData = body?.image_data;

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
      (body?.description !== undefined && typeof body.description !== 'string') ||
      description.length > 10000 ||
      !Array.isArray(categoryNames) ||
      categoryNames.length > 20 ||
      !categoryNames.every(
        (name: unknown) => typeof name === 'string' && name.trim().length > 0 && name.length <= 100,
      )
    ) {
      res.status(400).json({ error: 'Provide valid book details and categories' });
      return;
    }

    let imageBuffer: Buffer | null = null;
    let imageExtension: string | null = null;
    if (imageData !== undefined && imageData !== null && imageData !== '') {
      if (typeof imageData !== 'string') {
        res.status(400).json({ error: 'Invalid cover image' });
        return;
      }

      const match = IMAGE_DATA_URL_PATTERN.exec(imageData);
      if (!match) {
        res.status(400).json({ error: 'Cover image must be a JPEG, PNG, WebP, or GIF' });
        return;
      }

      const mimeType = match[1];
      const encodedImage = match[2];
      if (encodedImage.length > MAX_BASE64_LENGTH || encodedImage.length % 4 !== 0) {
        res.status(400).json({ error: 'Cover image must be 7 MB or smaller' });
        return;
      }

      const decodedImage = Buffer.from(encodedImage, 'base64');
      if (
        decodedImage.length === 0 ||
        decodedImage.length > MAX_IMAGE_BYTES ||
        decodedImage.toString('base64') !== encodedImage
      ) {
        res.status(400).json({ error: 'Invalid cover image data' });
        return;
      }

      const decodedExtension = IMAGE_EXTENSIONS[mimeType];
      if (!decodedExtension) {
        res.status(400).json({ error: 'Unsupported cover image type' });
        return;
      }

      imageBuffer = decodedImage;
      imageExtension = decodedExtension;
    }

    const normalizedCategories = [...new Set(categoryNames.map((name) => name.trim()))];
    const client = await pool.connect();
    let transactionStarted = false;
    let savedImagePath: string | null = null;

    try {
      await client.query('BEGIN');
      transactionStarted = true;

      const categoriesResult = await client.query(
        `SELECT category_id, name
         FROM categories
         WHERE name = ANY($1::text[])`,
        [normalizedCategories],
      );
      if (categoriesResult.rowCount !== normalizedCategories.length) {
        await client.query('ROLLBACK');
        transactionStarted = false;
        res.status(400).json({ error: 'One or more selected categories no longer exist' });
        return;
      }

      const bookResult = await client.query(
        `INSERT INTO books (title, author, price, stock_quantity, description)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING book_id`,
        [title, author, price, stockQuantity, description || null],
      );
      const bookId = bookResult.rows[0].book_id as number;

      const imageUrl = imageBuffer && imageExtension
        ? `/images/${bookId}-primary${imageExtension}`
        : null;

      for (const category of categoriesResult.rows) {
        await client.query(
          `INSERT INTO book_categories (book_id, category_id)
           VALUES ($1, $2)`,
          [bookId, category.category_id],
        );
      }

      if (imageBuffer && imageExtension && imageUrl) {
        await mkdir(IMAGE_DIRECTORY, { recursive: true });
        const imagePath = resolve(
          IMAGE_DIRECTORY,
          `${bookId}-primary${imageExtension}`,
        );
        await writeFile(imagePath, imageBuffer, { flag: 'wx' });
        savedImagePath = imagePath;
        await client.query(
          `INSERT INTO book_images (book_id, image_url, is_primary)
           VALUES ($1, $2, TRUE)`,
          [bookId, imageUrl],
        );
      }

      await client.query('COMMIT');
      transactionStarted = false;
      res.status(201).json({ book_id: bookId });
    } catch (error) {
      if (transactionStarted) {
        try {
          await client.query('ROLLBACK');
        } catch (rollbackError) {
          console.error('Book creation rollback failed:', rollbackError);
        }
      }
      if (savedImagePath) {
        try {
          await unlink(savedImagePath);
        } catch (cleanupError) {
          console.error('Cover image cleanup failed:', cleanupError);
        }
      }
      console.error('Book creation failed:', error);
      res.status(500).json({ error: 'Failed to create book' });
    } finally {
      client.release();
    }
  },
);

export default router;
