import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useStore } from "../lib/store";
import { Btn, InlineAlert, inputCls } from "../ui";
import wasteflowMark from "../assets/wasteflow-mark.png";
import facilityPavilionImg from "../assets/facility-pavilion.jpg";

export function AuthPage() {
  const { authMode, setAuthMode, closeAuth, login, register } = useStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<"operator" | "admin">("operator");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isLogin = authMode === "login";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (isLogin) {
        await login(email.trim(), password);
      } else {
        await register(name.trim(), email.trim(), password, role);
      }
    } catch (err: any) {
      setError(err.message || "Autentikasi gagal. Periksa kembali data Anda.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-paper lg:grid-cols-2">
      {/* Left: Form */}
      <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-16">
        <div className="view-enter mx-auto w-full max-w-[420px]">
          {/* Brand */}
          <button
            type="button"
            onClick={closeAuth}
            title="Kembali ke Dashboard"
            className="inline-flex items-center gap-2.5 text-start"
          >
            <img src={wasteflowMark} alt="" aria-hidden className="h-9 w-auto object-contain" />
            <span className="text-[20px] font-medium leading-none tracking-[-0.025em]">
              <span className="text-ink">Waste</span>
              <span className="text-deep-forest">Flow</span>
            </span>
          </button>

          {/* Heading & mode switch */}
          <h1 className="mt-8 text-[32px] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[36px]">
            {isLogin ? "Selamat Datang" : "Register"}
          </h1>
          <p className="mt-2 text-[14px] text-slate">
            {isLogin ? (
              <>
                Belum punya akun?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("register");
                    setError("");
                  }}
                  className="font-medium text-deep-forest underline underline-offset-4"
                >
                  Daftar disini
                </button>
              </>
            ) : (
              <>
                Sudah punya akun?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("login");
                    setError("");
                  }}
                  className="font-medium text-deep-forest underline underline-offset-4"
                >
                  Masuk disini
                </button>
              </>
            )}
          </p>

          {/* Form */}
          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {error && <InlineAlert title={error} />}

            {!isLogin && (
              <>
                <div>
                  <label htmlFor="auth-name" className="eyebrow mb-1.5 block text-slate">
                    Nama Lengkap
                  </label>
                  <input
                    id="auth-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Masukkan nama lengkap"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label htmlFor="auth-role" className="eyebrow mb-1.5 block text-slate">
                    Peran
                  </label>
                  <select
                    id="auth-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as "operator" | "admin")}
                    className={inputCls}
                  >
                    <option value="operator">Operator TPS3R</option>
                    <option value="admin">Admin / Evaluator</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label htmlFor="auth-email" className="eyebrow mb-1.5 block text-slate">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@gmail.com"
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="eyebrow mb-1.5 block text-slate">
                Kata Sandi
              </label>
              <div className="relative flex items-center">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="@#*% "
                  className={`${inputCls} pe-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                  className="absolute end-0 inset-y-1.5 flex w-11 items-center justify-center border-s border-line text-slate hover:text-ink"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="size-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <Btn type="submit" disabled={loading} className="min-h-12 w-full rounded-full">
                {loading
                  ? "Memproses..."
                  : isLogin
                    ? "Masuk ke Dashboard"
                    : "Buat Akun"}
              </Btn>
            </div>
          </form>
        </div>
      </div>

      {/* Right: Illustration */}
      <div className="relative hidden overflow-hidden rounded-s-[28px] bg-[#E8F5EE] lg:block">
        <img
          src={facilityPavilionImg}
          alt="Ilustrasi fasilitas pengolahan sampah TPS3R WasteFlow"
          className="h-full w-full object-cover object-center"
        />
      </div>
    </div>
  );
}
