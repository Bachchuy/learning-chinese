"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AccountPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [account, setAccount] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setAccount(data.user?.email ?? null);
      setBusy(false);
    }).catch(() => { setMessage("Không thể kiểm tra phiên đăng nhập."); setBusy(false); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setAccount(session?.user.email ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const mode = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
    setBusy(true); setMessage("");
    try {
      const supabase = createClient();
      const result = mode === "signup"
        ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + "/auth/confirm" } })
        : await supabase.auth.signInWithPassword({ email, password });
      if (result.error) setMessage("Không thể xác thực. Kiểm tra thông tin hoặc thử lại.");
      else if (result.data.session) { router.replace("/"); router.refresh(); }
      else setMessage("Kiểm tra email để xác nhận tài khoản.");
    } catch { setMessage("Dịch vụ xác thực chưa khả dụng."); }
    finally { setBusy(false); }
  }
  async function signOut() {
    setBusy(true);
    try {
      const { error } = await createClient().auth.signOut();
      if (error) { setMessage("Không thể đăng xuất. Hãy thử lại."); return; }
      router.replace("/"); router.refresh();
    } catch { setMessage("Không thể đăng xuất. Hãy thử lại."); }
    finally { setBusy(false); }
  }
  return <section className="max-w-md mx-auto bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
    <h1 className="text-2xl font-bold">Tài khoản</h1>
    <p className="text-sm text-[#475569]">Đăng nhập để lưu bộ thẻ và tiến độ cá nhân. Tra từ vẫn miễn phí không cần tài khoản.</p>
    {account ? <><p>{account}</p><button disabled={busy} onClick={signOut} className="w-full bg-[#1D4ED8] text-white rounded-lg p-3">Đăng xuất</button></> :
      <form onSubmit={authenticate} className="space-y-3">
        <label className="block text-sm">Email<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="block w-full border border-[#CBD5E1] rounded-lg p-3 mt-1"/></label>
        <label className="block text-sm">Mật khẩu<input required minLength={8} type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="block w-full border border-[#CBD5E1] rounded-lg p-3 mt-1"/></label>
        <button disabled={busy} value="signin" type="submit" className="w-full bg-[#1D4ED8] text-white rounded-lg p-3 disabled:opacity-50">Đăng nhập</button>
        <button disabled={busy} value="signup" type="submit" className="w-full border border-[#CBD5E1] rounded-lg p-3 disabled:opacity-50">Tạo tài khoản</button>
      </form>}
    {message && <p role="status" className="text-sm text-[#475569]">{message}</p>}
  </section>;
}
