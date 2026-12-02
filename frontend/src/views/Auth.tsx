import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useStore } from "../lib/store";
import { Btn, cn, Field, inputCls } from "../ui";
import wasteflowMark from "../assets/wasteflow-mark.png";
import authPavilionImg from "../assets/auth-pavilion.jpg";

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <img src={wasteflowMark} alt="" aria-hidden className="h-9 w-auto shrink-0 object-contain" />
      <span className="text-[21px] font-medium leading-none tracking-[-0.025em]">
        <span className="text-ink">Waste</span>
        <span className="text-deep-forest">Flow</span>
      </span>
    </div>
  );
}

function PasswordInput({
  id,
  value,
  onChange,
  onBlur,
  invalid,
  autoComplete,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  invalid?: boolean;
  autoComplete: string;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div
      className={cn(
        "flex min-h-12 w-full items-stretch overflow-hidden rounded-xl border bg-paper transition-[border-color] duration-150 focus-within:border-ink hover:border-mist",
        invalid ? "border-danger" : "border-line-strong",
      )}
    >
      <input
        id={id}
        type={shown ? "text" : "password"}
        autoComplete={autoComplete}
        placeholder="@#*%"
        value={value}
        aria-invalid={invalid || undefined}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        className="min-w-0 flex-1 bg-transparent px-3.5 text-base text-ink placeholder:text-stone focus:outline-none sm:text-[14px]"
      />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        aria-pressed={shown}
        className="inline-flex w-12 shrink-0 items-center justify-center border-s border-line text-slate transition-colors hover:bg-rail hover:text-ink"
      >
        {shown ? (
          <EyeOff className="size-[18px]" strokeWidth={1.6} aria-hidden />
        ) : (
          <Eye className="size-[18px]" strokeWidth={1.6} aria-hidden />
        )}
      </button>
    </div>
  );
}

export default function Auth() {
  const { authView, setAuthView, login, register } = useStore();
  const uid = useId();
  const isRegister = authView === "register";

  const [name, setName] = useState("");
  const [role, setRole] = useState("Pengelola TPS3R");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  const show = (k: string) => submitted || touched[k];
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const nameErr =
    isRegister && show("name") && !name.trim() ? "Masukkan nama lengkap Anda." : undefined;
  const roleErr =
    isRegister && show("role") && !role.trim()
      ? "Masukkan peran Anda, misalnya Role Admin atau Pengelola TPS3R."
      : undefined;
  const emailErr =
    show("email") && !email.trim()
      ? "Masukkan alamat email."
      : show("email") && !emailOk
        ? "Format email belum valid, contoh: example@gmail.com."
        : undefined;
  const passErr =
    show("password") && !password
      ? "Masukkan kata sandi."
      : show("password") && password.length < 4
        ? "Kata sandi minimal 4 karakter."
        : undefined;

  const switchMode = (mode: "login" | "register") => {
    setAuthView(mode);
    setSubmitted(false);
    setTouched({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    const hasErr =
      !email.trim() ||
      !emailOk ||
      !password ||
      password.length < 4 ||
      (isRegister && (!name.trim() || !role.trim()));
    if (hasErr) return;

    if (isRegister) {
      register({ name: name.trim(), role: role.trim(), email: email.trim(), password });
    } else {
      login(email.trim(), password);
    }
  };

  return (
    <div className="min-h-screen bg-rail lg:grid lg:grid-cols-2">
      <main
        id="main"
        className="flex min-h-screen flex-col justify-center px-6 py-10 sm:px-12 lg:px-16 xl:px-20"
      >
        <div className="mx-auto w-full max-w-[440px]">
          <div className="mb-10 lg:mb-12">
            <Brand />
          </div>

          <div className="mb-7 overflow-hidden rounded-2xl border border-line lg:hidden">
            <img
              src={authPavilionImg}
              alt="Ilustrasi fasilitas TPS3R WasteFlow"
              className="h-44 w-full object-cover object-center"
            />
          </div>

          <h1 className="text-[32px] font-medium leading-[1.12] tracking-[-0.025em] text-ink sm:text-[36px]">
            {isRegister ? "Register" : "Selamat Datang"}
          </h1>
          <p className="mt-2.5 text-[14px] text-slate">
            {isRegister ? "Sudah punya akun? " : "Belum punya akun? "}
            <button
              type="button"
              onClick={() => switchMode(isRegister ? "login" : "register")}
              className="font-medium text-deep-forest underline decoration-deep-forest/60 underline-offset-4 transition-colors hover:text-deep-forest-hover hover:decoration-deep-forest"
            >
              {isRegister ? "Masuk disini" : "Daftar disini"}
            </button>
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
            {isRegister && (
              <>
                <Field label="Nama Lengkap" htmlFor={`${uid}-name`} error={nameErr}>
                  <input
                    id={`${uid}-name`}
                    type="text"
                    autoComplete="name"
                    placeholder="Contoh: Budi Santoso"
                    value={name}
                    aria-invalid={!!nameErr || undefined}
                    onChange={(e) => setName(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                    className={cn(inputCls, "min-h-12")}
                  />
                </Field>

                <Field label="Peran" htmlFor={`${uid}-role`} error={roleErr}>
                  <select
                    id={`${uid}-role`}
                    value={role}
                    aria-invalid={!!roleErr || undefined}
                    onChange={(e) => setRole(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, role: true }))}
                    className={cn(inputCls, "min-h-12")}
                  >
                    <option value="Pengelola TPS3R">Pengelola TPS3R</option>
                    <option value="Admin">Admin</option>
                  </select>
                </Field>
              </>
            )}

            <Field label="Email" htmlFor={`${uid}-email`} error={emailErr}>
              <input
                id={`${uid}-email`}
                type="email"
                autoComplete="email"
                placeholder="example@gmail.com"
                value={email}
                aria-invalid={!!emailErr || undefined}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                className={cn(inputCls, "min-h-12")}
              />
            </Field>

            <Field label="Kata Sandi" htmlFor={`${uid}-password`} error={passErr}>
              <PasswordInput
                id={`${uid}-password`}
                value={password}
                onChange={setPassword}
                onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                invalid={!!passErr}
                autoComplete={isRegister ? "new-password" : "current-password"}
              />
            </Field>

            <div className="pt-2">
              <Btn type="submit" className="min-h-12 w-full text-[14px]">
                {isRegister ? "Buat Akun" : "Masuk ke Dashboard"}
              </Btn>
            </div>
          </form>
        </div>
      </main>

      <aside
        aria-hidden
        className="relative hidden min-h-screen overflow-hidden rounded-s-[28px] lg:block"
      >
        <img
          src={authPavilionImg}
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      </aside>
    </div>
  );
}
