"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";

type RoleValue = "USER" | "ADMIN" | "SUPER_ADMIN";

const ROLE_OPTIONS: { value: RoleValue; label: string }[] = [
  { value: "USER", label: "Pengguna" },
  { value: "ADMIN", label: "Admin" },
  { value: "SUPER_ADMIN", label: "SuperAdmin" },
];

const ROLE_HOME: Record<RoleValue, string> = {
  USER: "/user/dashboard",
  ADMIN: "/admin",
  SUPER_ADMIN: "/super-admin",
};

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<RoleValue>("USER");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Login gagal");
        return;
      }

      const target =
        typeof data.redirectTo === "string"
          ? data.redirectTo
          : (ROLE_HOME[data.user?.role as RoleValue] ?? "/user/dashboard");

      router.push(target);
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server");
    } finally {
      setLoading(false);
    }
  }

  const activeRoleLabel =
    ROLE_OPTIONS.find((item) => item.value === role)?.label ?? "Pengguna";

  return (
    <main className="login-page">
      <section className="login-card" aria-label="Login portal">
        <aside className="login-banner">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <span>U</span>
            </div>
            <div>
              <strong>PLN UP3 Tallo</strong>
              <small>Makassar</small>
            </div>
          </div>

          <div className="banner-copy">
            <p>PORTAL AKUNTANSI INTERNAL</p>
            <h1>Satu portal untuk anggaran dan realisasi.</h1>
            <span>
              Pantau pencairan anggaran dan kelola pencatatan keuangan PLN UP3
              Tallo Makassar secara aman lintas unit kerja.
            </span>
          </div>

          <p className="banner-footer">
            UP3 TALLO MAKASSAR&nbsp;&nbsp; | &nbsp;&nbsp;TARAKANUDINARA3256
          </p>
        </aside>

        <section className="login-form-panel">
          <div className="login-form">
            <div className="portal-label">AKSES PORTAL</div>
            <h2>Masuk ke portal</h2>
            <p>Pilih peran untuk melanjutkan ke aplikasi.</p>

            <div className="role-tabs" role="tablist" aria-label="Peran pengguna">
              {ROLE_OPTIONS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={role === item.value}
                  className={role === item.value ? "active" : ""}
                  onClick={() => setRole(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit}>
              <h3>Pemantauan anggaran</h3>
              <p className="form-description">
                Pantau anggaran, realisasi, laporan, dan status kegiatan
              </p>

              <label htmlFor="email">Email atau username</label>
              <div className="input-wrap">
                <Mail size={16} />
                <input
                  id="email"
                  type="text"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nama@email.com"
                  autoComplete="username"
                  required
                />
              </div>

              <label htmlFor="password">Kata sandi</label>
              <div className="input-wrap">
                <LockKeyhole size={16} />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={
                    showPassword
                      ? "Sembunyikan kata sandi"
                      : "Tampilkan kata sandi"
                  }
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>

              {error && (
                <div className="login-error" role="alert">
                  {error}
                </div>
              )}

              <button
                className="submit-button"
                type="submit"
                disabled={loading}
              >
                {loading ? "Memproses..." : `Masuk sebagai ${activeRoleLabel}`}
                {!loading && <ArrowRight size={16} />}
              </button>
            </form>
            <p className="support-text">
              Butuh bantuan? Hubungi admin UP3 Tallo Makassar.
            </p>
          </div>
        </section>
      </section>
    </main>
  );
}