import { LogoutButton } from "./logout";

interface RoleHeaderProps {
  roleLabel: string;
  badgeColorClass: string;
  title: string;
  name: string | null;
  email: string;
}

export function RoleHeader({
  roleLabel,
  badgeColorClass,
  title,
  name,
  email,
}: RoleHeaderProps) {
  return (
    <header className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-6">
      <div>
        <span
          className={`text-xs font-semibold uppercase tracking-wide ${badgeColorClass}`}
        >
          Simora · {roleLabel}
        </span>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-500">
          {name ?? email} ({email})
        </p>
      </div>
      <LogoutButton />
    </header>   
  );
}