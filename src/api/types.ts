/** Typed shapes for the parts of the Toolshop REST API that this framework uses. */

export interface Address {
  street: string;
  house_number?: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
}

export interface RegisterUserPayload {
  first_name: string;
  last_name: string;
  dob: string; // YYYY-MM-DD, user must be 18-75 years old
  phone: string;
  email: string;
  password: string;
  address: Address;
}

export interface RegisteredUser {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
}

/** A registered user plus the clear-text password the test created it with. */
export interface TestUser {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  password: string;
  address: Address;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export interface UserProfile {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  role?: string;
}

export interface Category {
  id: string;
  name: string;
  slug?: string;
  parent_id?: string | null;
}

export interface CategoryNode extends Category {
  sub_categories: CategoryNode[];
}

export interface Brand {
  id: string;
  name: string;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  is_location_offer: boolean;
  is_rental: boolean;
  in_stock: boolean;
  is_eco_friendly?: boolean;
  category: Category;
  brand: Brand;
}

export interface Paginated<T> {
  current_page: number;
  data: T[];
  from: number | null;
  to: number | null;
  last_page: number;
  per_page: number;
  total: number;
}

export interface ProductQuery {
  page?: number;
  sort?: string; // e.g. "price,asc"
  by_category?: string;
  by_brand?: string;
  between?: string; // e.g. "price,1,100"
  q?: string;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  invoice_date?: string;
  total: number | string;
  billing_street?: string;
  billing_city?: string;
  billing_country?: string;
  user_id?: string;
}

/** 422 responses are a map of field name -> list of messages. */
export type ValidationErrors = Record<string, string[]>;

/** Generic error body, e.g. 401 {"error": "..."} or 404 {"message": "..."}. */
export interface ApiErrorBody {
  error?: string;
  message?: string;
}
