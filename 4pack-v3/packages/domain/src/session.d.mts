export function signOutCurrentSession<T>(client: { auth: { signOut(options: {scope: "local"}): Promise<T> } }): Promise<T>;
