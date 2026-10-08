export async function verifySeedIdentities(authAdmin, credentials) {
  for (const [name, account] of Object.entries(credentials)) {
    const { data, error } = await authAdmin.getUserById(account.userId);
    if (error || !data?.user || data.user.id !== account.userId
      || data.user.email?.toLowerCase() !== account.email.toLowerCase()) {
      throw new Error(`${name}: identité synthétique seedée ${account.userId} absente ou incohérente. Exécutez pnpm db:reset avant le provisioning E2E.`);
    }
  }
}
