import { View } from "react-native";
import { Tabs } from "expo-router";
import { useSettings } from "../../lib/settings-context";
import { AnimatedTabIcon } from "../../components/AnimatedIcon";
import {
  House,
  Barbell,
  ForkKnife,
  ChefHat,
  TrendUp,
  User,
} from "phosphor-react-native";

function TabIcon({ icon, focused, accent }: { icon: React.ReactNode; focused: boolean; accent: string }) {
  return (
    <AnimatedTabIcon focused={focused}>
      <View style={{
        alignItems: "center", justifyContent: "center",
        width: 44, paddingVertical: 5, borderRadius: 12,
        backgroundColor: focused ? `${accent}22` : "transparent",
      }}>
        {icon}
      </View>
    </AnimatedTabIcon>
  );
}

export default function TabsLayout() {
  const { colors: S, t, lang } = useSettings();

  return (
    <Tabs
      key={lang}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor:   S.accent,
        tabBarInactiveTintColor: S.muted,
        tabBarStyle: {
          backgroundColor: S.tabBg,
          borderTopColor:  S.tabBorder,
          borderTopWidth:  1,
          paddingBottom:   26,
          paddingTop:      11,
          height:          84,
        },
        tabBarLabelStyle: {
          fontFamily: "HankenGrotesk_500Medium",
          fontSize:   10,
          letterSpacing: 0.3,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("tab.home"),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused} accent={S.accent} icon={<House size={23} color={color as string} weight="light" />} />
          ),
        }}
      />
      <Tabs.Screen
        name="workout"
        options={{
          title: t("tab.workout"),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused} accent={S.accent} icon={<Barbell size={23} color={color as string} weight="light" />} />
          ),
        }}
      />
      <Tabs.Screen
        name="nutrition"
        options={{
          title: t("tab.nutrition"),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused} accent={S.accent} icon={<ForkKnife size={23} color={color as string} weight="light" />} />
          ),
        }}
      />
      <Tabs.Screen
        name="recipes"
        options={{
          title: t("tab.recipes"),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused} accent={S.accent} icon={<ChefHat size={23} color={color as string} weight="light" />} />
          ),
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: t("tab.progress"),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused} accent={S.accent} icon={<TrendUp size={23} color={color as string} weight="light" />} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("tab.profile"),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused} accent={S.accent} icon={<User size={23} color={color as string} weight="light" />} />
          ),
        }}
      />
    </Tabs>
  );
}
