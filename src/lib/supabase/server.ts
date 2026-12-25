import {cookies} from 'next/headers'
import {createServerClient} from '@supabase/ssr'

export async function createClient() {
    const cookieStore= await cookies()  // Lấy cookieStore từ Next.js headers
    return createServerClient(  //trả về những giá trị: một client Supabase được cấu hình với cookieStore và các biến môi trường cho URL và khóa ẩn danh Supabase
        process.env.NEXT_PUBLIC_SUPABASE_URL!,  // Sử dụng biến môi trường cho URL Supabase
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,  // Sử dụng biến môi trường cho khóa ẩn danh Supabase
        {cookies:{  // Cấu hình cookieStore cho Supabase
            getAll() {  // Lấy tất cả cookie từ cookieStore
                return cookieStore.getAll()  // Trả về tất cả cookie từ cookieStore
            },
            setAll(cookiesToSet) {  // Thiết lập tất cả cookie trong cookieStore
                try{
                    cookiesToSet.forEach(({name, value, options})=>{  // Lặp qua từng cookie để thiết lập
                        cookieStore.set(name, value, options)
                    })
                } catch {
                    // Block catch này là cố ý:
                    // Trong Next.js, nếu hàm này được gọi từ một Server Component thuần túy,
                    // Next.js không cho phép ghi cookie (chỉ cho phép đọc).
                    // Việc bọc try/catch giúp tránh làm crash trang khi Server Component chỉ cần đọc session
                }
            }
        } }
    )
}