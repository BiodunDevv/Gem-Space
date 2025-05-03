import { AppColors } from "@/constants/AppColors";
import useAuth from "@/hooks/useAuthStore";
import { MaterialIcons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { TouchableOpacity } from "react-native";

export default function EnrollStudent() {
  const router = useRouter();
  const { userData } = useAuth();
  return (
    <Stack.Screen
      options={{
        title: "Enroll Student",
        headerShown: true,
        headerTitleStyle: {
          color: AppColors.white,
          fontWeight: "bold",
          fontSize: 18,
        },
        headerShadowVisible: false,
        headerStyle: {
          backgroundColor: AppColors.primary,
        },
        headerLeft: () => (
          <TouchableOpacity
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace("/(tabs)");
              }
            }}
            style={{ padding: 8, marginLeft: 4 }}
          >
            <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        ),
        headerRight: () => (
          <TouchableOpacity style={{ padding: 8, marginRight: 4 }}>
            <MaterialIcons name="refresh" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        ),
      }}
    />
  );
}
