import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import express, { type NextFunction, type Request, type Response } from 'express';
import session from 'express-session';
import multer from 'multer';
import { FileSessionStore } from './data/fileSessionStore.js';
import {
  DATA_DIR,
  admins,
  categories,
  foodItems,
  getCategoryName,
  getLiveQueueGroups,
  getNextAdminId,
  getNextFoodId,
  getNextOrderDetailId,
  getNextOrderId,
  getNextQueueToken,
  getNextReviewId,
  getNextUserId,
  getNowServingToken,
  getQueueAheadCount,
  orderDetails,
  orders,
  recalculateFoodRating,
  reviews,
  saveDatabase,
  loadDatabase,
  siteSettings,
  users,
  type AdminRole,
  type FoodItem,
  type OrderStatus,
} from './data/store.js';
import { validateAndHashIdCard, verifyRegisteredIdCard } from './utils/idCardAuth.js';

declare module 'express-session' {
  interface Cookie {
    partitioned?: boolean;
  }
  interface SessionData {
    userId?: number;
    userName?: string;
    studentIdNumber?: string;
    idCardPhoto?: string;
    idCardHash?: string;
    idCardDimensions?: string;
    studentSessionId?: string;
    loginTime?: string;
    lastActivityAt?: string;
    sessionExpiresAt?: string;
    rememberMe?: boolean;
    sessionVerifyToken?: string;
    loginToken?: string;
    forgotPasswordToken?: string;
    registerToken?: string;
    cartToken?: string;
    checkoutToken?: string;
    reviewToken?: string;
    cart?: Record<string, number>;
    lastOrderId?: number;
    adminId?: number;
    adminName?: string;
    adminRole?: AdminRole;
    adminCsrf?: string;
  }
}

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
const FOOD_IMAGES_DIR = path.join(ROOT_DIR, 'public', 'assets', 'images', 'food');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const sessionStore = new FileSessionStore(DATA_DIR);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Please upload a valid image file (PNG, JPG, WEBP, or GIF).'));
    }
  },
});

app.set('trust proxy', 1);
app.set('view engine', 'ejs');
app.set('views', path.join(ROOT_DIR, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use('/assets', express.static(path.join(ROOT_DIR, 'public', 'assets')));
