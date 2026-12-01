import api from "./api";

export interface BookData {
  book_id: number;
  title: string;
  author: string;
  price: number;
  stock_quantity: number;
  description: string | null;
  image_url: string | null;
  categories: string;
  category_names: string[];
}

export interface DashboardCategory {
  category_id: number;
  name: string;
  description: string | null;
}

export interface DashboardUser {
  user_id: number;
  username: string;
  email: string;
  role: string;
  created_at: string;
  order_count: number;
  monetary: number;
  last_order_at: string | null;
  days_since_last_order: number | null;
}

export interface DashboardOrderItem {
  book_id: number | null;
  title: string;
  quantity: number;
  unit_price: number;
}

export interface DashboardOrder {
  order_id: number;
  user_id: number | null;
  customer_name: string;
  total_amount: number;
  payment_status: 'paid' | 'not paid';
  created_at: string;
  items: DashboardOrderItem[];
}

export interface SalesAnalytics {
  summary: {
    total_orders: number;
    revenue: number;
    average_order_value: number;
  };
  monthlySales: {
    month: string;
    revenue: number;
    order_count: number;
  }[];
  bestSellingBooks: {
    book_id: number | null;
    title: string;
    units_sold: number;
    revenue: number;
  }[];
}

export interface PopularBookData {
  book_id: number | null;
  title: string;
  units_sold: number;
}

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  message: string;
  read: boolean;
  created_at: string;
}

export async function sendContactMessage(input: {
  name: string;
  email: string;
  message: string;
}) {
  return api.post<{ message: string }>('/api/contact', input);
}

export async function getContactMessages() {
  return api.get<ContactMessage[]>('/api/admin/contact-messages');
}

export async function markContactMessageRead(id: number) {
  return api.patch<{ message: string }>(`/api/admin/contact-messages/${id}/read`);
}

export async function deleteContactMessage(id: number) {
  return api.delete<{ message: string }>(`/api/admin/contact-messages/${id}`);
}

export async function getToday(
  threshold: number = 5
) {
  return api.get("/api/get/getToday", {
    params: {
      threshold,
    },
  });
}

export async function getBook(
  threshold: number = 5
) {
  return api.get<BookData[]>("/api/get/getBook", {
    params: {
      threshold,
    },
  });
}

export async function getCategories() {
  return api.get<string[]>("/api/get/getCategories");
}

export async function getCategoryDetails() {
  return api.get<DashboardCategory[]>("/api/get/getCategoryDetails");
}

export async function createCategory(input: {
  name: string;
  description: string;
}) {
  return api.post<{ name: string }>("/api/post/createCategory", input);
}

export async function updateCategory(
  categoryId: number,
  input: { name: string; description: string },
) {
  return api.put<DashboardCategory>(`/api/post/updateCategory/${categoryId}`, input);
}

export async function deleteCategory(categoryId: number) {
  return api.delete<{ category_id: number }>(
    `/api/post/deleteCategory/${categoryId}`,
  );
}

export async function createBook(input: {
  title: string;
  author: string;
  price: number;
  stock_quantity: number;
  description: string;
  categories: string[];
  image_data: string | null;
}) {
  return api.post<{ book_id: number }>("/api/post/createBook", input);
}

export async function updateBookData(
  bookId: number,
  input: {
    title: string;
    author: string;
    price: number;
    stock_quantity: number;
    description: string;
    categories: string[];
  },
) {
  return api.put<{ book_id: number }>(`/api/post/updateBook/${bookId}`, input);
}

export async function deleteBook(bookId: number) {
  return api.delete<{ book_id: number; image_cleanup_failed: boolean }>(
    `/api/post/deleteBook/${bookId}`,
  );
}

export async function getUsers() {
  return api.get<DashboardUser[]>("/api/get/getUsers");
}

export async function getOrders() {
  return api.get<DashboardOrder[]>("/api/get/getOrders");
}

export async function getMyOrders() {
  return api.get<DashboardOrder[]>("/api/get/myOrders");
}

export async function changeMyOrders(id: number) {
  return api.post<{ order_id: number; payment_status: DashboardOrder['payment_status'] }>(
    "/api/post/changeMyOrders",
    {
      orderId: id,
    },
  );
}


export async function getSales() {
  return api.get<SalesAnalytics>("/api/get/getSales");
}

export async function getPopularBook() {
  return api.get<PopularBookData[]>("/api/get/popularBook");
}