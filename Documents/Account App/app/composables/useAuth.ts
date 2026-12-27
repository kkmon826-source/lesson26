export type AuthUser = {
  id: string;
  email: string | null;
};

type MeResponse = {
  user: AuthUser;
  memberships: Array<{ role: string; company: { id: string; name: string } }>;
  company: { id: string; name: string } | null;
  role: string | null;
};

export async function useAuth() {
  const user = useState<AuthUser | null>("auth-user", () => null);
  const company = useState<MeResponse["company"]>("auth-company", () => null);
  const role = useState<string | null>("auth-role", () => null);
  const memberships = useState<MeResponse["memberships"]>("auth-memberships", () => []);
  const ready = useState("auth-ready", () => false);

  const { data, refresh } = await useAsyncData("auth-me", async () => {
    try {
      return unwrapSession(await useRequestFetch()<MeResponse>("/api/auth/me")) as MeResponse | null;
    } catch {
      return null;
    }
  });

  function apply(session: MeResponse | null) {
    user.value = session?.user ?? null;
    company.value = session?.company ?? null;
    role.value = session?.role ?? null;
    memberships.value = session?.memberships ?? [];
    ready.value = true;
  }

  apply(data.value ?? null);

  async function reload() {
    await refresh();
    apply(data.value ?? null);
  }

  async function login(email: string, password: string) {
    await $fetch("/api/auth/login", { method: "POST", body: { email, password } });
    await reload();
  }

  async function register(email: string, password: string) {
    await $fetch("/api/auth/register", { method: "POST", body: { email, password } });
    await reload();
  }

  async function logout() {
    await $fetch("/api/auth/logout", { method: "POST" });
    apply(null);
  }

  async function requestPasswordReset(email: string) {
    await $fetch("/api/auth/forgot-password", { method: "POST", body: { email } });
  }

  async function resetPassword(password: string) {
    await $fetch("/api/auth/reset-password", { method: "POST", body: { password } });
    await reload();
  }

  return {
    user,
    company,
    role,
    memberships,
    ready,
    isLoggedIn: computed(() => Boolean(user.value)),
    reload,
    login,
    register,
    logout,
    requestPasswordReset,
    resetPassword,
  };
}
