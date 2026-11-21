import { router } from "expo-router";
import { signOutCurrentSession } from "@4pack/domain";
import{Page,Card,Copy,Action}from'../../features/importer/ui';
import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

type Profile = {
  full_name: string;
  role: "importer" | "operator" | "admin";
};

const roleLabels: Record<Profile["role"], string> = {
  importer: "Importador",
  operator: "Agente de carga verificado",
  admin: "Administrador"
};

export default function ProfileScreen() {
  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    const client = supabase;
    if (!client) return;

    client.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      setEmail(data.user.email ?? "");

      const { data: currentProfile } = await client
        .from("profiles")
        .select("full_name, role")
        .eq("id", data.user.id)
        .single<Profile>();

      setProfile(currentProfile);
    });
  }, []);

  async function signOut() {
    if (supabase) await signOutCurrentSession(supabase);
    router.replace("/login");
  }

  return (
    <Page title={profile?.full_name??'Perfil'} kicker="CUENTA 4PACK">
      <Card><Copy muted>ROL</Copy><Copy>{profile?roleLabels[profile.role]:'Cargando…'}</Copy><Copy muted>CORREO</Copy><Copy>{email}</Copy></Card>
      <Action label="Cerrar sesión" onPress={signOut} secondary loadingLabel="Cerrando sesión…"/>
    </Page>
  );
}
