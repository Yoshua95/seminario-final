import { Tabs } from "expo-router";
import { ImporterTabBar } from "../../features/importer/floating-tabs";
export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <ImporterTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: "Inicio" }} />
      <Tabs.Screen name="opportunities" options={{ title: "Cargas" }} />
      <Tabs.Screen name="operations" options={{ title: "Operaciones" }} />
      <Tabs.Screen name="profile" options={{ title: "Perfil" }} />
    </Tabs>
  );
}
