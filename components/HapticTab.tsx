import React from "react";
import { TouchableOpacity, Platform } from "react-native";
import * as Haptics from "expo-haptics";

export function HapticTab(props: any) {
  const { onPress, ...restProps } = props;

  const handlePress = () => {
    if (Platform.OS === "ios") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress && onPress();
  };

  return <TouchableOpacity {...restProps} onPress={handlePress} />;
}
