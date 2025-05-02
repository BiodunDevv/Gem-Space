import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  Image,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

import { AppColors } from "@/constants/AppColors";

const { width } = Dimensions.get("window");

// Helper function to darken a color (add this near the top of your file)
const darkenColor = (color: string, percent: number): string => {
  // For hex colors like "#4285F4"
  if (color.startsWith("#")) {
    const hex = color.slice(1);
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);

    const factor = (100 - percent) / 100;
    const dr = Math.floor(r * factor);
    const dg = Math.floor(g * factor);
    const db = Math.floor(b * factor);

    return `#${dr.toString(16).padStart(2, "0")}${dg
      .toString(16)
      .padStart(2, "0")}${db.toString(16).padStart(2, "0")}`;
  }

  // For named colors or RGB, just return a darkened fallback
  return color === AppColors.primary
    ? "#2a3990"
    : color === AppColors.secondary
    ? "#006d61"
    : color === AppColors.accent
    ? "#b15615"
    : "#333333";
};

const illustrations = {
  welcome: require("@/assets/images/Welcome.jpg"),
  schedule: require("@/assets/images/Schedule.jpg"),
  resources: require("@/assets/images/Resources.jpg"),
  ai: require("@/assets/images/Ai.jpg"),
  connect: require("@/assets/images/Connect.jpg"),
  health: require("@/assets/images/Health.jpg"),
};

const slides = [
  {
    id: "1",
    title: "Welcome to GEM SPACE",
    subtitle: "Your academic journey, simplified",
    description:
      "An AI-powered assistant designed to help university students succeed academically and foster collaboration.",
    icon: "school",
    illustration: illustrations.welcome,
    bgColor: AppColors.primary,
  },
  {
    id: "2",
    title: "Smart Schedule Manager",
    subtitle: "Never miss a deadline again",
    description:
      "Sync class timetables, track assignments/exams, and receive timely reminders for all your academic commitments.",
    icon: "calendar-today",
    illustration: illustrations.schedule,
    bgColor: AppColors.secondary,
  },
  {
    id: "3",
    title: "Resource Finder",
    subtitle: "All your study materials in one place",
    description:
      "Access and share notes, textbooks, and past questions organized by course code. Learn collaboratively with peers.",
    icon: "library-books",
    illustration: illustrations.resources,
    bgColor: AppColors.accent,
  },
  {
    id: "4",
    title: "AI Study Buddy",
    subtitle: "Your personal learning assistant",
    description:
      "Get explanations, summaries, and practice quizzes powered by advanced AI to enhance your understanding.",
    icon: "psychology",
    illustration: illustrations.ai,
    bgColor: AppColors.primary,
  },
  {
    id: "5",
    title: "Peer Connect",
    subtitle: "Find your perfect study group",
    description:
      "Connect with students who share your courses and interests. Form study groups and collaborate on projects.",
    icon: "people",
    illustration: illustrations.connect,
    bgColor: AppColors.secondary,
  },
  {
    id: "6",
    title: "Wellness Check-ins",
    subtitle: "Balance academics and well-being",
    description:
      "Track your stress levels, get self-care reminders, and access resources to maintain mental health during busy academic periods.",
    icon: "favorite",
    illustration: illustrations.health,
    bgColor: AppColors.accent,
  },
];

export default function Welcome({ onComplete }: { onComplete: () => void }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;
  const flatListRef = useRef<FlatList>(null);
  const slideAnim = useRef(new Animated.Value(0)).current;

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnimEntrance = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    // Start with a short delay to ensure smooth transition
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnimEntrance, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
      ]).start();
    }, 100);
  }, [fadeAnim, slideAnimEntrance]);

  const viewableItemsChanged = useRef(({ viewableItems }: any) => {
    setCurrentIndex(viewableItems[0]?.index || 0);
  }).current;

  const viewConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const scrollTo = (index: number) => {
    if (flatListRef.current) {
      flatListRef.current.scrollToIndex({ index });
    }
  };

  const handleNext = () => {
    if (currentIndex < slides.length - 1) {
      scrollTo(currentIndex + 1);
    } else {
      // Add exit animation
      Animated.timing(slideAnim, {
        toValue: -width,
        duration: 400,
        useNativeDriver: true,
      }).start(() => {
        onComplete();
      });
    }
  };

  const handleSkip = () => {
    onComplete();
  };

  const renderSlide = ({ item }: { item: (typeof slides)[0] }) => {
    return (
      <View style={[styles.slide, { backgroundColor: item.bgColor }]}>
        <View style={styles.upperSection}>
          {/* Update the illustration container for better fill */}
          <View style={styles.illustrationContainer}>
            <Image
              source={item.illustration}
              style={styles.illustration}
              resizeMode="cover" // Changed from "contain" to "cover"
            />
            {/* Add a subtle gradient overlay for better text readability if needed */}
            <LinearGradient
              colors={["transparent", item.bgColor + "80"]}
              style={styles.imageOverlay}
            />
          </View>
        </View>

        <View style={styles.lowerSection}>
          {/* Icon */}
          <View style={styles.iconContainer}>
            <MaterialIcons
              name={item.icon as any}
              size={40}
              color={item.bgColor}
            />
          </View>

          {/* Content */}
          <View style={styles.contentContainer}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.subtitle}>{item.subtitle}</Text>
            <Text style={styles.description}>{item.description}</Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <Animated.View
      style={[
        styles.container,
        { opacity: fadeAnim, transform: [{ translateY: slideAnimEntrance }] },
      ]}
    >
      <FlatList
        ref={flatListRef}
        data={slides}
        renderItem={renderSlide}
        horizontal
        showsHorizontalScrollIndicator={false}
        pagingEnabled
        bounces={false}
        keyExtractor={(item) => item.id}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          {
            useNativeDriver: false,
          }
        )}
        onViewableItemsChanged={viewableItemsChanged}
        viewabilityConfig={viewConfig}
        scrollEventThrottle={32}
      />

      {/* Bottom controls */}
      <View style={styles.controlsContainer}>
        {/* Indicators */}
        <View style={styles.indicatorContainer}>
          {slides.map((_, index) => {
            const inputRange = [
              (index - 1) * width,
              index * width,
              (index + 1) * width,
            ];

            const scale = scrollX.interpolate({
              inputRange,
              outputRange: [0.8, 1.2, 0.8],
              extrapolate: "clamp",
            });

            const opacity = scrollX.interpolate({
              inputRange,
              outputRange: [0.4, 1, 0.4],
              extrapolate: "clamp",
            });

            return (
              <Animated.View
                key={`indicator-${index}`}
                style={[
                  styles.indicator,
                  {
                    opacity,
                    transform: [{ scale }],
                    backgroundColor: slides[currentIndex].bgColor,
                  },
                ]}
              />
            );
          })}
        </View>

        {/* Navigation buttons */}
        <View style={styles.buttonContainer}>
          {currentIndex > 0 && (
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => scrollTo(currentIndex - 1)}
            >
              <Ionicons
                name="chevron-back"
                size={24}
                color={AppColors.primary}
              />
            </TouchableOpacity>
          )}

          <TouchableOpacity style={[styles.skipButton]} onPress={handleSkip}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.nextButton,
              currentIndex === slides.length - 1 && styles.getStartedButton,
              {
                backgroundColor:
                  currentIndex === slides.length - 1
                    ? "transparent"
                    : slides[currentIndex].bgColor,
              },
            ]}
            onPress={handleNext}
            activeOpacity={0.8}
          >
            {currentIndex === slides.length - 1 ? (
              <LinearGradient
                colors={[
                  slides[currentIndex].bgColor,
                  darkenColor(slides[currentIndex].bgColor, 20),
                ]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.getStartedGradient}
              >
                <Text style={styles.getStartedText}>Get Started</Text>
                <MaterialIcons
                  name="arrow-forward"
                  size={18}
                  color="#FFFFFF"
                  style={styles.getStartedIcon}
                />
              </LinearGradient>
            ) : (
              <Ionicons
                name="chevron-forward"
                size={24}
                color={AppColors.white}
              />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

// Add Text component since we're not using ThemedText
const Text = ({
  style,
  children,
}: {
  style?: any;
  children: React.ReactNode;
}) => (
  <Animated.Text style={[{ color: AppColors.white }, style]}>
    {children}
  </Animated.Text>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: AppColors.background,
  },
  slide: {
    width,
    height: "100%",
  },
  upperSection: {
    height: "50%",
    width: "100%", // Ensure full width
    overflow: "hidden", // Prevent image overflow
    justifyContent: "center",
    alignItems: "center",
  },
  illustrationContainer: {
    width: "100%", // Use full width
    height: "100%", // Use full height of the upper section
    position: "relative", // For overlay positioning
  },
  illustration: {
    width: "100%",
    height: "100%",
    borderBottomLeftRadius: 0, // Remove any border radius if present
    borderBottomRightRadius: 0,
  },
  // Add a new style for the gradient overlay
  imageOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 60, // Adjust height as needed
    zIndex: 1,
  },
  lowerSection: {
    height: "50%",
    backgroundColor: AppColors.white,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 30,
    position: "relative", // For proper icon positioning
    zIndex: 2, // Ensure it sits above the image if needed
  },
  iconContainer: {
    position: "absolute",
    top: -30,
    left: width / 2 - 30,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: AppColors.white,
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    zIndex: 3, // Ensure it sits on top
  },
  contentContainer: {
    marginTop: 40,
    alignItems: "center",
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    marginBottom: 10,
    color: AppColors.darkText,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 18,
    fontWeight: "500",
    marginBottom: 20,
    color: AppColors.darkText,
    textAlign: "center",
  },
  description: {
    fontSize: 16,
    color: AppColors.lightText,
    textAlign: "center",
    lineHeight: 24,
  },
  controlsContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  indicatorContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 20,
  },
  indicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginHorizontal: 6,
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  backButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: AppColors.white,
    justifyContent: "center",
    alignItems: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  nextButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  nextText: {
    color: AppColors.white,
    fontWeight: "bold",
    fontSize: 14,
  },
  skipButton: {
    padding: 10,
  },
  skipText: {
    color: AppColors.lightText,
    fontWeight: "500",
  },
  getStartedButton: {
    width: 160,
    height: 50,
    borderRadius: 25,
    overflow: "hidden",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    backgroundColor: "transparent",
  },
  getStartedGradient: {
    width: "100%",
    height: "100%",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  getStartedText: {
    color: AppColors.white,
    fontSize: 10,
    marginRight: 8,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  getStartedIcon: {
    marginLeft: 4,
    transform: [{ translateX: 2 }],
  },
});
