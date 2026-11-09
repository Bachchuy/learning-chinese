import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  // 1. Dùng 'let' để có thể gán lại response khi cookies được cập nhật
  let supabaseResponse = NextResponse.next({
    request,
  })

  // 2. Tạo client và gán vào biến supabase (KHÔNG return ở đây)
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          // Cập nhật cookies cho cả request (Next.js server) và response (trình duyệt)
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // 3. Thẩm định danh tính user và âm thầm refresh token nếu sắp hết hạn
  // Dùng getUser() để server Supabase kiểm tra tính hợp lệ của token
  await supabase.auth.getUser()

  // 4. Trả về response đã kèm theo cookie mới nhất cho Next.js
  return supabaseResponse
}