import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";

// Database types
export type User = Database["public"]["Tables"]["users"]["Row"];
export type UserInsert = Database["public"]["Tables"]["users"]["Insert"];
export type UserUpdate = Database["public"]["Tables"]["users"]["Update"];

export type Operator = Database["public"]["Tables"]["operators"]["Row"];
export type Category = Database["public"]["Tables"]["categories"]["Row"];
export type Product = Database["public"]["Tables"]["products"]["Row"];
export type Order = Database["public"]["Tables"]["orders"]["Row"];
export type CreditRequest = Database["public"]["Tables"]["credit_requests"]["Row"];

export type OrderStatus = Database["public"]["Enums"]["order_status"];
export type CreditRequestStatus = Database["public"]["Enums"]["credit_request_status"];
export type PaymentMethod = Database["public"]["Enums"]["payment_method"];
export type UserRole = Database["public"]["Enums"]["user_role"];

// Zod schemas for validation
export const userProfileSchema = z.object({
  name: z.string().min(1, "Name is required").max(100, "Name too long"),
  email: z.string().email("Invalid email address"),
});

export const productSchema = z.object({
  name: z.string().min(1, "Product name is required").max(200, "Name too long"),
  description: z.string().optional(),
  price_mmk: z.number().int().min(1, "Price must be positive"),
  price_credits: z.number().min(0.01, "Credit price must be positive"),
  operator_id: z.string().min(1, "Operator is required"),
  category_id: z.string().min(1, "Category is required"),
  sort_order: z.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});

export const orderSchema = z.object({
  product_id: z.string().min(1, "Product is required"),
  phone_number: z.string()
    .min(8, "Phone number too short")
    .max(15, "Phone number too long")
    .regex(/^[0-9+\-\s()]+$/, "Invalid phone number format"),
  price_credits: z.number().min(0.01, "Price must be positive"),
});

export const creditRequestSchema = z.object({
  amount_mmk: z.number().int().min(1000, "Minimum amount is 1000 MMK"),
  credits_requested: z.number().min(10, "Minimum credits is 10"),
  payment_method: z.enum(["kpay", "wavepay"]),
});

export const adminUserUpdateSchema = z.object({
  credits: z.number().min(0, "Credits cannot be negative"),
  role: z.enum(["user", "admin"]),
  is_banned: z.boolean(),
});

export const operatorSchema = z.object({
  name: z.string().min(1, "Name is required").max(50, "Name too long"),
  display_name: z.string().min(1, "Display name is required").max(100, "Display name too long"),
  color_scheme: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid color format"),
  logo_url: z.string().url().optional().or(z.literal("")),
  is_active: z.boolean().default(true),
});

export const categorySchema = z.object({
  name: z.string().min(1, "Name is required").max(50, "Name too long"),
  display_name: z.string().min(1, "Display name is required").max(100, "Display name too long"),
  icon: z.string().min(1, "Icon is required").max(10, "Icon too long"),
  sort_order: z.number().int().min(0).default(0),
  is_active: z.boolean().default(true),
});

// Payment method display names
export const paymentMethodLabels: Record<PaymentMethod, string> = {
  kpay: "KPay",
  wavepay: "Wave Pay"
};

// Order status display names
export const orderStatusLabels: Record<OrderStatus, string> = {
  pending: "Pending Approval",
  approved: "Approved",
  denied: "Denied", 
  completed: "Completed"
};

// Credit request status display names  
export const creditRequestStatusLabels: Record<CreditRequestStatus, string> = {
  pending: "Pending Approval",
  approved: "Approved",
  denied: "Denied"
};

// Status colors for UI
export const orderStatusColors: Record<OrderStatus, string> = {
  pending: "text-yellow-600 bg-yellow-100",
  approved: "text-green-600 bg-green-100", 
  denied: "text-red-600 bg-red-100",
  completed: "text-blue-600 bg-blue-100"
};

export const creditRequestStatusColors: Record<CreditRequestStatus, string> = {
  pending: "text-yellow-600 bg-yellow-100",
  approved: "text-green-600 bg-green-100",
  denied: "text-red-600 bg-red-100"
};

// Extended types for API responses
export type ProductWithDetails = Product & {
  operator: Operator;
  category: Category;
};

export type OrderWithDetails = Order & {
  product: ProductWithDetails;
  user: Pick<User, "id" | "name" | "email">;
};

export type CreditRequestWithUser = CreditRequest & {
  user: Pick<User, "id" | "name" | "email">;
};

// Form types
export type ProductForm = z.infer<typeof productSchema>;
export type OrderForm = z.infer<typeof orderSchema>;
export type CreditRequestForm = z.infer<typeof creditRequestSchema>;
export type UserProfileForm = z.infer<typeof userProfileSchema>;
export type AdminUserUpdateForm = z.infer<typeof adminUserUpdateSchema>;
export type OperatorForm = z.infer<typeof operatorSchema>;
export type CategoryForm = z.infer<typeof categorySchema>;

// Default credit packages
export const defaultCreditPackages = [
  { credits: 10, mmk: 1000, label: "10 C" },
  { credits: 30, mmk: 3000, label: "30 C" }, 
  { credits: 50, mmk: 5000, label: "50 C" },
  { credits: 100, mmk: 10000, label: "100 C" }
];

// Phone number validation
export const phoneNumberRegex = /^(09|\+?959)[0-9]{7,9}$/;
export const validatePhoneNumber = (phone: string): boolean => {
  return phoneNumberRegex.test(phone.replace(/[\s\-()]/g, ""));
};

// Credit conversion utilities
export const mmkToCredits = (mmk: number): number => mmk / 100;
export const creditsToMmk = (credits: number): number => credits * 100;

// Format currency
export const formatMmk = (amount: number): string => {
  return new Intl.NumberFormat("en-US").format(amount) + " MMK";
};

export const formatCredits = (amount: number): string => {
  return amount.toFixed(2) + " C";
};