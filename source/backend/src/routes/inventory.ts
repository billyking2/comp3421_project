import { Router, Request, Response } from 'express';
import { unlink } from 'node:fs/promises';
import pool from '../config/db';
import { requireAdmin, requireAuth } from '../controllers/requireAuth';
import {
  getBookImagePath,
  linkBookCategories,
  parseBookInput,
  resolveBookCategoryIds,
} from '../utils/book';

const router = Router();

router.put(
  '/updateBook/:bookId',
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response): Promise<void> => {
    const bookId = Number(req.params.bookId);
    const book = parseBookInput(req.body);
    if (
      !Number.isSafeInteger(bookId) ||
      bookId < 1 ||
      !book
    ) {
      res.status(400).json({ error: 'Provide valid book details and categories' });
      return;
    }

    const client = await pool.connect();
    let transactionStarted = false;

    try {
      await client.query('BEGIN');
      transactionStarted = true;

      const categoryIds = await resolveBookCategoryIds(client, book.categories);
      if (!categoryIds) {
        await client.query('ROLLBACK');
        transactionStarted = false;
        res.status(400).json({ error: 'One or more selected categories no longer exist' });
        return;
      }

      const bookResult = await client.query(
        `UPDATE books
         SET title = $1,
             author = $2,
             price = $3,
             stock_quantity = $4,
             description = $5
         WHERE book_id = $6
         RETURNING book_id`,
        [
          book.title,
          book.author,
          book.price,
          book.stockQuantity,
          book.description || null,
          bookId,
        ],
      );
      if (bookResult.rowCount === 0) {
        await client.query('ROLLBACK');
        transactionStarted = false;
        res.status(404).json({ error: 'Book not found' });
        return;
      }

      await client.query('DELETE FROM book_categories WHERE book_id = $1', [bookId]);
      await linkBookCategories(client, bookId, categoryIds);

      await client.query('COMMIT');
      transactionStarted = false;
      res.json({ book_id: bookId });
    } catch (error) {
      if (transactionStarted) {
        try {
          await client.query('ROLLBACK');
        } catch (rollbackError) {
          console.error('Book update rollback failed:', rollbackError);
        }
      }

      console.error('Book update failed:', error);
      res.status(500).json({ error: 'Failed to update book' });
    } finally {
      client.release();
    }
  },
);

router.delete(
  '/deleteBook/:bookId',
  requireAuth,
  requireAdmin,
  async (req: Request, res: Response): Promise<void> => {
    const bookId = Number(req.params.bookId);
    if (!Number.isSafeInteger(bookId) || bookId < 1) {
      res.status(400).json({ error: 'Invalid book ID' });
      return;
    }

    const client = await pool.connect();
    let transactionStarted = false;
    try {
      await client.query('BEGIN');
      transactionStarted = true;

      const imageResult = await client.query(
        `SELECT image_url
         FROM book_images
         WHERE book_id = $1 AND is_primary = TRUE
         LIMIT 1`,
        [bookId],
      );
      const deleteResult = await client.query(
        'DELETE FROM books WHERE book_id = $1 RETURNING book_id',
        [bookId],
      );

      if (deleteResult.rowCount === 0) {
        await client.query('ROLLBACK');
        transactionStarted = false;
        res.status(404).json({ error: 'Book not found' });
        return;
      }

      await client.query('COMMIT');
      transactionStarted = false;

      let imageCleanupFailed = false;
      const imageUrl = imageResult.rows[0]?.image_url;
      const imageMatch =
        typeof imageUrl === 'string'
          ? /^\/images\/(\d+)-primary\.(jpg|jpeg|png|webp|gif)$/.exec(imageUrl)
          : null;
      if (imageMatch && Number(imageMatch[1]) === bookId) {
        const imagePath = getBookImagePath(bookId, `.${imageMatch[2]}`);
        try {
          await unlink(imagePath);
        } catch (error) {
          if (
            typeof error === 'object' &&
            error !== null &&
            'code' in error &&
            error.code !== 'ENOENT'
          ) {
            imageCleanupFailed = true;
            console.error('Deleted book cover cleanup failed:', error);
          }
        }
      }

      res.json({ book_id: bookId, image_cleanup_failed: imageCleanupFailed });
    } catch (error) {
      if (transactionStarted) {
        try {
          await client.query('ROLLBACK');
        } catch (rollbackError) {
          console.error('Book deletion rollback failed:', rollbackError);
        }
      }
      console.error('Book deletion failed:', error);
      res.status(500).json({ error: 'Failed to delete book' });
    } finally {
      client.release();
    }
  },
);

export default router;
