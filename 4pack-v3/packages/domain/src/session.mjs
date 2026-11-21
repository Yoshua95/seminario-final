// A role mismatch or a normal logout must not revoke another device's session.
export function signOutCurrentSession(client) {
  return client.auth.signOut({ scope: "local" });
}
