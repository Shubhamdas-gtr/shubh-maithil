export type Product = {
  id: string;
  name: string;
  slug: string;
  category: string;
  unit_label: string | null;
  description: string | null;
  price: number;
  image_url: string | null;
  in_stock: boolean;
  is_featured: boolean;
  created_at: string;
};

export type StoreSettings = {
  id: number;
  store_name: string;
  whatsapp_number: string;
  updated_at: string;
};

export type Admin = {
  user_id: string;
  created_at: string;
};

export interface CartItem extends Product {
  quantity: number;
}

export type ProductInsert = Omit<Product, "id" | "created_at"> & {
  id?: string;
  created_at?: string;
};

export type ProductUpdate = Partial<Product>;

export type StoreSettingsInsert = Omit<StoreSettings, "updated_at"> & {
  id?: number;
  updated_at?: string;
};

export type StoreSettingsUpdate = Partial<StoreSettings>;

export interface Database {
  public: {
    Tables: {
      products: {
        Row: Product;
        Insert: ProductInsert;
        Update: ProductUpdate;
        Relationships: [];
      };
      store_settings: {
        Row: StoreSettings;
        Insert: StoreSettingsInsert;
        Update: StoreSettingsUpdate;
        Relationships: [];
      };
      admins: {
        Row: Admin;
        Insert: Admin;
        Update: Partial<Admin>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}
