import { PRIMARY_COLOR } from "@/constants/utils";
import { useTheme } from "@/context/theme-context";
import { MaterialIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import colors from "tailwindcss/colors"; // Import the Tailwind palette

export default function TabsLayout() {
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';

    return (
        <Tabs
            screenOptions={{
                tabBarLabelStyle: { fontSize: 13 },
                // Active tab gets your custom green
                tabBarActiveTintColor: PRIMARY_COLOR, 
                // Inactive tabs get a standard Tailwind gray depending on the theme
                tabBarInactiveTintColor: isDark ? colors.gray[400] : colors.gray[500], 
                tabBarStyle: {
                    backgroundColor: isDark ? colors.gray[900] : colors.white, 
                    borderTopColor: isDark ? colors.gray[800] : colors.gray[200], 
                },
                headerShown: false,
                // A very light green from Tailwind for the ripple effect on press
                headerPressColor: colors.green[100], 
                headerPressOpacity: 0.5,
                headerTitleAlign: 'center',
                
                // Extra options for the screens where headers ARE shown (Profile & Settings)
                headerStyle: {
                    backgroundColor: isDark ? colors.gray[900] : colors.white,
                },
                headerTintColor: isDark ? colors.white : colors.gray[900],
            }}
        >   
            <Tabs.Screen name="index" options={{ 
                title: 'Accueil', 
                tabBarIcon: ({color, size}) => (
                    <MaterialIcons name="home" size={size} color={color} />
                ),
            }} />
            <Tabs.Screen name="weighings" options={{ 
                title: 'Pesées', 
                tabBarIcon: ({color, size}) => (
                    <MaterialIcons name="list" size={size} color={color} />
                ),
                headerShown: false,
            }} />
            <Tabs.Screen name="profile" options={{ 
                title: 'Profil', 
                tabBarIcon: ({color, size}) => (
                    <MaterialIcons name="person" size={size} color={color} />
                ),
                headerShown: false,
            }} />
            <Tabs.Screen name="settings" options={{ 
                title: "Paramètres",
                tabBarIcon: ({color, size}) => (
                    <MaterialIcons name="settings" size={size} color={color} />
                ),
                headerShown: false,
            }} />
        </Tabs>
    );
}