import { useState } from "react";
import { ArrowLeft, LogIn, UserPlus } from "lucide-react";
import { useStore } from "../lib/store";
import { Btn, Card, Field, InlineAlert, inputCls } from "../ui";
import wasteflowMark from "../assets/wasteflow-mark.png";

export function AuthPage() {
  const { authMode, setAuthMode, closeAuth, login, register } = useStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("admin@wasteflow.id");
  const [password, setPassword] = useState("Password123!");
  const [role, setRole] = useState<"operator" | "admin">("operator");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (authMode === "login") {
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-rail px-4 py-10">
      <div className="view-enter w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-2.5">
            <img src={wasteflowMark} alt="" aria-hidden className="h-11 w-auto object-contain" />
            <span className="text-[24px] font-medium leading-none tracking-[-0.025em]">
              <span className="text-ink">Waste</span>
              <span className="text-deep-forest">Flow</span>
            </span>
          </div>
          <p className="mt-2 text-[14px] text-slate">
            {authMode === "login"
              ? "Masuk untuk mengakses sistem pendukung keputusan TPS3R"
              : "Buat akun pengelola atau operator TPS3R"}
          </p>
        </div>

        <Card>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <InlineAlert title={error} />}

            {authMode === "register" && (
              <>
                <Field label="Nama Lengkap" htmlFor="auth-name" required>
                  <input
                    id="auth-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className={inputCls}
                  />
                </Field>
                <Field label="Peran (Role)" htmlFor="auth-role" required>
                  <select
                    id="auth-role"
                    value={role}
                    onChange={(e) => setRole(e.target.value as "operator" | "admin")}
                    className={inputCls}
                  >
                    <option value="operator">Operator TPS3R</option>
                    <option value="admin">Admin / Evaluator</option>
                  </select>
                </Field>
              </>
            )}

            <Field label="Email" htmlFor="auth-email" required>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@wasteflow.id"
                className={inputCls}
              />
            </Field>

            <Field label="Kata Sandi" htmlFor="auth-password" required>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className={inputCls}
              />
            </Field>

            <Btn
              type="submit"
              disabled={loading}
              className="w-full"
              leading={
                authMode === "login" ? (
                  <LogIn className="size-4" strokeWidth={1.5} />
                ) : (
                  <UserPlus className="size-4" strokeWidth={1.5} />
                )
              }
            >
              {loading
                ? "Memproses..."
                : authMode === "login"
                  ? "Masuk ke Dashboard"
                  : "Buat Akun"}
            </Btn>

            {authMode === "login" && (
              <div className="rounded-xl border border-line bg-rail p-3 text-[12px] text-slate">
                <p className="font-medium text-ink">Akun Demo Seeder:</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEmail("admin@wasteflow.id");
                      setPassword("Password123!");
                    }}
                    className="rounded-lg border border-line bg-paper px-2.5 py-1 hover:border-sage-leaf"
                  >
                    Admin (admin@wasteflow.id)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail("operator@wasteflow.id");
                      setPassword("Password123!");
                    }}
                    className="rounded-lg border border-line bg-paper px-2.5 py-1 hover:border-sage-leaf"
                  >
                    Operator (operator@wasteflow.id)
                  </button>
                </div>
              </div>
            )}

            <p className="pt-1 text-center text-[13px] text-slate">
              {authMode === "login" ? (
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
                    Daftar di sini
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
                    Masuk di sini
                  </button>
                </>
              )}
            </p>
          </form>
        </Card>

        <div className="text-center">
          <Btn
            variant="text"
            size="sm"
            onClick={closeAuth}
            leading={<ArrowLeft className="size-4" strokeWidth={1.5} />}
          >
            Kembali ke Dashboard
          </Btn>
        </div>
      </div>
    </div>
  );
}
