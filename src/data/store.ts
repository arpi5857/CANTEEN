import fs from 'node:fs';
import path from 'node:path';
import { hashDataUriBytes } from '../utils/idCardAuth.js';
import { pool } from './database.js';

export type OrderStatus =
  | 'Pending'
  | 'Accepted'
  | 'Preparing'
  | 'Ready for Pickup'
  | 'Completed'
  | 'Cancelled';

export type PaymentMethod = 'Cash' | 'Online';
export type PaymentStatus = 'Unpaid' | 'Paid';
export type AdminRole = 'admin' | 'owner';

export interface User {
  user_id: number;
  full_name: string;
  student_id_number: string;
  email: string;
  phone: string;
  id_card_photo: string;
  id_card_hash: string;
  id_card_dimensions?: string;
  last_session_id?: string;
  last_login_at?: string;
  password: string;
  active: boolean;
  created_at: string;
}

export interface Admin {
  admin_id: number;
  full_name: string;
  email: string;
  role: AdminRole;
  password: string;
  created_at: string;
}

export interface Category {
  category_id: number;
  category_name: string;
  description: string | null;
}

export interface FoodItem {
  food_id: number;
  category_id: number;
  food_name: string;
  description: string;
  price: number;
  image: string;
  rating: number;
  rating_count: number;
  stock_count: number;
  is_available: number;
  is_recommended?: boolean;
  created_at: string;
}

export interface Review {
  review_id: number;
  food_id: number;
  user_id: number;
  user_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface Order {
  order_id: number;
  user_id: number;
  pickup_token: string;
  queue_number: number;
  total_amount: number;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  payment_reference: string | null;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  paid_at: string | null;
  created_at: string;
}

export interface OrderDetail {
  order_detail_id: number;
  order_id: number;
  food_id: number;
  food_name: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
}

export const siteSettings = {
  studentWebsiteOpen: true,
  maintenanceMessage:
    'The student ordering portal is currently paused by the Admin. Please check back shortly.',
};

function nowIso(): string {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

export const categories: Category[] = [
  { category_id: 1, category_name: 'Snacks', description: null },
  { category_id: 2, category_name: 'Main Course', description: null },
  { category_id: 3, category_name: 'South Indian', description: null },
  { category_id: 4, category_name: 'Beverages', description: null },
  { category_id: 5, category_name: 'Desserts', description: null },
  { category_id: 6, category_name: 'Fast Food', description: null },
];

export const foodItems: FoodItem[] = [
  {
    food_id: 1,
    category_id: 1,
    food_name: 'Samosa',
    description: 'Crispy potato-filled snack',
    price: 20,
    image: 'samosa.jpeg',
    rating: 0,
    rating_count: 0,
    stock_count: 30,
    is_available: 1,
    is_recommended: true,
    created_at: nowIso(),
  },
  {
    food_id: 2,
    category_id: 1,
    food_name: 'Vada Pav',
    description: 'Mumbai famous street food',
    price: 25,
    image: 'vada-pav.jpeg',
    rating: 0,
    rating_count: 0,
    stock_count: 25,
    is_available: 1,
    is_recommended: true,
    created_at: nowIso(),
  },
  {
    food_id: 3,
    category_id: 2,
    food_name: 'Pav Bhaji',
    description: 'Spicy vegetable bhaji with pav',
    price: 30,
    image: 'pav-bhaji.jpeg',
    rating: 0,
    rating_count: 0,
    stock_count: 20,
    is_available: 1,
    created_at: nowIso(),
  },
  {
    food_id: 4,
    category_id: 3,
    food_name: 'Masala Dosa',
    description: 'Crispy dosa with potato filling',
    price: 35,
    image: 'masala-dosa.jpeg',
    rating: 0,
    rating_count: 0,
    stock_count: 20,
    is_available: 1,
    is_recommended: true,
    created_at: nowIso(),
  },
  {
    food_id: 5,
    category_id: 3,
    food_name: 'Idli Sambar',
    description: 'Soft idli with hot sambar',
    price: 30,
    image: 'idli-sambar.jpg',
    rating: 0,
    rating_count: 0,
    stock_count: 25,
    is_available: 1,
    created_at: nowIso(),
  },
  {
    food_id: 6,
    category_id: 1,
    food_name: 'Sandwich',
    description: 'Fresh vegetable sandwich',
    price: 40,
    image: 'sandwich.jpg',
    rating: 0,
    rating_count: 0,
    stock_count: 18,
    is_available: 1,
    created_at: nowIso(),
  },
  {
    food_id: 7,
    category_id: 6,
    food_name: 'Veg Pizza',
    description: 'Cheesy vegetable pizza',
    price: 60,
    image: 'veg-pizza.jpg',
    rating: 0,
    rating_count: 0,
    stock_count: 12,
    is_available: 1,
    created_at: nowIso(),
  },
  {
    food_id: 8,
    category_id: 1,
    food_name: 'Bhel Puri',
    description: 'Mumbai style bhel puri',
    price: 25,
    image: 'bhel-puri.jpg',
    rating: 0,
    rating_count: 0,
    stock_count: 20,
    is_available: 1,
    created_at: nowIso(),
  },
  {
    food_id: 9,
    category_id: 4,
    food_name: 'Cold Coffee',
    description: 'Chilled coffee with milk',
    price: 45,
    image: 'cold-coffee.jpg',
    rating: 0,
    rating_count: 0,
    stock_count: 22,
    is_available: 1,
    is_recommended: true,
    created_at: nowIso(),
  },
  {
    food_id: 10,
    category_id: 5,
    food_name: 'Gulab Jamun',
    description: 'Sweet milk-based dessert',
    price: 20,
    image: 'gulab-jamun.jpg',
    rating: 0,
    rating_count: 0,
    stock_count: 24,
    is_available: 1,
    created_at: nowIso(),
  },
];

export const users: User[] = [];

export const admins: Admin[] = [
  {
    admin_id: 1,
    full_name: 'Harshita',
    email: 'harshita@gmail.com',
    role: 'admin',
    password: process.env.ADMIN_PASSWORD_HASH || '$2b$10$ajtoM0iLOYHs2bLGc7k8DuRDOQVd0O6fRy1waH0qbXWviOEANMyO2',
    created_at: nowIso(),
  },
];

// Starts empty — no fake reviews generated
export const reviews: Review[] = [];
export const orders: Order[] = [];
export const orderDetails: OrderDetail[] = [];

let nextUserId = 1;
let nextAdminId = 2;
let nextFoodId = 11;
let nextOrderId = 1;
let nextOrderDetailId = 1;
let nextReviewId = 1;
let nextQueueNumber = 101;

export function getNextUserId(): number {
  return nextUserId++;
}

export function getNextAdminId(): number {
  return nextAdminId++;
}

export function getNextFoodId(): number {
  return nextFoodId++;
}

export function getNextOrderId(): number {
  return nextOrderId++;
}

export function getNextOrderDetailId(): number {
  return nextOrderDetailId++;
}

export function getNextReviewId(): number {
  return nextReviewId++;
}

export function getNextQueueToken(): { queueNumber: number; pickupToken: string } {
  const queueNumber = nextQueueNumber++;
  return {
    queueNumber,
    pickupToken: `Q-${queueNumber}`,
  };
}

export function getQueueAheadCount(order: Order): number {
  if (order.status === 'Ready for Pickup' || order.status === 'Completed' || order.status === 'Cancelled') {
    return 0;
  }
  return orders.filter(
    (o) =>
      o.queue_number < order.queue_number &&
      (o.status === 'Pending' || o.status === 'Accepted' || o.status === 'Preparing')
  ).length;
}

export function getNowServingToken(): string {
  const ready = orders
    .filter((o) => o.status === 'Ready for Pickup')
    .sort((a, b) => a.queue_number - b.queue_number);
  if (ready.length > 0) return ready[0].pickup_token;
  const active = orders
    .filter((o) => o.status === 'Preparing' || o.status === 'Accepted')
    .sort((a, b) => a.queue_number - b.queue_number);
  if (active.length > 0) return active[0].pickup_token;
  return '—';
}

export function getLiveQueueGroups(): { preparingTokens: Order[]; readyTokens: Order[] } {
  const preparingTokens = orders
    .filter((o) => o.status === 'Pending' || o.status === 'Accepted' || o.status === 'Preparing')
    .sort((a, b) => a.queue_number - b.queue_number);
  const readyTokens = orders
    .filter((o) => o.status === 'Ready for Pickup')
    .sort((a, b) => a.queue_number - b.queue_number);
  return { preparingTokens, readyTokens };
}

export function getCategoryName(categoryId: number): string {
  return categories.find((c) => c.category_id === categoryId)?.category_name ?? '';
}

export function recalculateFoodRating(foodId: number): void {
  const food = foodItems.find((f) => f.food_id === foodId);
  if (!food) return;
  const itemReviews = reviews.filter((r) => r.food_id === foodId);
  if (itemReviews.length === 0) {
    food.rating = 0;
    food.rating_count = 0;
    return;
  }
  const sum = itemReviews.reduce((acc, r) => acc + r.rating, 0);
  food.rating = Number((sum / itemReviews.length).toFixed(1));
  food.rating_count = itemReviews.length;
}

export const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE_PATH = path.join(DATA_DIR, 'canteenease-db.json');

interface PersistedSnapshot {
  users?: User[];
  admins?: Admin[];
  foodItems?: FoodItem[];
  reviews?: Review[];
  orders?: Order[];
  orderDetails?: OrderDetail[];
  siteSettings?: {
    studentWebsiteOpen: boolean;
    maintenanceMessage: string;
  };
  counters?: {
    nextUserId: number;
    nextAdminId: number;
    nextFoodId: number;
    nextOrderId: number;
    nextOrderDetailId: number;
    nextReviewId: number;
    nextQueueNumber: number;
  };
}

let pendingWrite: Promise<void> = Promise.resolve();

export function saveDatabase(): Promise<void> {
  const snapshot: PersistedSnapshot = {
    users,
    admins,
    foodItems,
    reviews,
    orders,
    orderDetails,
    siteSettings: { ...siteSettings },
    counters: {
      nextUserId,
      nextAdminId,
      nextFoodId,
      nextOrderId,
      nextOrderDetailId,
      nextReviewId,
      nextQueueNumber,
    },
  };

  const payload = JSON.stringify(snapshot);

  const write = pendingWrite.catch(() => {}).then(async () => {
    if (pool) {
      await pool.query(
        `INSERT INTO canteenease.app_data (id, data)
         VALUES (1, $1::jsonb)
         ON CONFLICT (id)
         DO UPDATE SET
           data = EXCLUDED.data,
           updated_at = NOW()`,
        [payload]
      );
    } else {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('DATABASE_URL is missing');
      }

      fs.mkdirSync(DATA_DIR, { recursive: true });
      const tmpPath = `${DB_FILE_PATH}.tmp`;
      fs.writeFileSync(tmpPath, payload, 'utf8');
      fs.renameSync(tmpPath, DB_FILE_PATH);
    }
  });

  pendingWrite = write;
  return write;
}

export async function loadDatabase(): Promise<void> {
  let parsed: PersistedSnapshot;

  if (pool) {
    const result = await pool.query(
      'SELECT data FROM canteenease.app_data WHERE id = 1'
    );

    if (result.rows.length === 0) {
      await saveDatabase();
      return;
    }

    parsed = result.rows[0].data as PersistedSnapshot;
  } else {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('DATABASE_URL is missing');
    }

    if (!fs.existsSync(DB_FILE_PATH)) return;

    parsed = JSON.parse(
      fs.readFileSync(DB_FILE_PATH, 'utf8')
    ) as PersistedSnapshot;
  }

  if (Array.isArray(parsed.users)) {
    users.splice(
      0,
      users.length,
      ...parsed.users.map((u) => ({
        ...u,
        id_card_hash:
          u.id_card_hash ||
          (u.id_card_photo
            ? hashDataUriBytes(u.id_card_photo)
            : ''),
      }))
    );
  }

  if (Array.isArray(parsed.admins) && parsed.admins.length > 0) {
    admins.splice(0, admins.length, ...parsed.admins);
  }

  if (Array.isArray(parsed.foodItems)) {
    foodItems.splice(0, foodItems.length, ...parsed.foodItems);
  }

  if (Array.isArray(parsed.reviews)) {
    reviews.splice(0, reviews.length, ...parsed.reviews);
  }

  if (Array.isArray(parsed.orders)) {
    orders.splice(0, orders.length, ...parsed.orders);
  }

  if (Array.isArray(parsed.orderDetails)) {
    orderDetails.splice(
      0,
      orderDetails.length,
      ...parsed.orderDetails
    );
  }

  if (parsed.siteSettings) {
    siteSettings.studentWebsiteOpen =
      Boolean(parsed.siteSettings.studentWebsiteOpen);

    if (parsed.siteSettings.maintenanceMessage) {
      siteSettings.maintenanceMessage =
        String(parsed.siteSettings.maintenanceMessage);
    }
  }

  if (parsed.counters) {
    nextUserId = Math.max(1, Number(parsed.counters.nextUserId) || nextUserId);
    nextAdminId = Math.max(2, Number(parsed.counters.nextAdminId) || nextAdminId);
    nextFoodId = Math.max(1, Number(parsed.counters.nextFoodId) || nextFoodId);
    nextOrderId = Math.max(1, Number(parsed.counters.nextOrderId) || nextOrderId);
    nextOrderDetailId = Math.max(1, Number(parsed.counters.nextOrderDetailId) || nextOrderDetailId);
    nextReviewId = Math.max(1, Number(parsed.counters.nextReviewId) || nextReviewId);
    nextQueueNumber = Math.max(101, Number(parsed.counters.nextQueueNumber) || nextQueueNumber);
  }
}
