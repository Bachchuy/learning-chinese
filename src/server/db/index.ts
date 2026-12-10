//?Tại sao cần file này? Vì Drizzle ORM cần một file cấu hình để biết cách kết nối đến cơ sở dữ liệu PostgreSQL, cũng như nơi tìm schema để tạo các migration. File này cũng giúp Drizzle biết được thông tin về dialect (ngôn ngữ truy vấn) và các thông tin xác thực cơ sở dữ liệu.
import { drizzle } from "drizzle-orm/postgres-js";  // Drizzle ORM cho PostgreSQL
import postgres from "postgres";  // Thư viện postgres-js để kết nối PostgreSQL
import * as schema from "./schema"; // Import schema từ file schema.ts
import * as dotenv from "dotenv";   // Thư viện dotenv để nạp biến môi trường từ file .env.local

// Đảm bảo nạp biến môi trường từ .env.local trước khi kết nối
dotenv.config({ path: ".env.local" });

const rawConnectionString = process.env.DATABASE_URL;

if (!rawConnectionString) {
  throw new Error("❌ DATABASE_URL is missing in environment variables!");
}

// Tự động loại bỏ dấu ngoặc kép/đơn hoặc khoảng trắng thừa nếu lỡ dán vào Vercel
const connectionString = rawConnectionString.trim().replace(/^["']|["']$/g, "");

// Đối với Supabase transaction pooler, tắt prefetch (prepare: false)
const client = postgres(connectionString, { prepare: false, connect_timeout: 8, max: 5 });

export const db = drizzle(client, { schema });  // Tạo đối tượng db từ Drizzle ORM, sử dụng client và schema đã định nghĩa
