import Constants from "expo-constants";
import { Platform } from "react-native";

const host = Constants.expoConfig?.hostUri?.split(":")[0];
const fallback = Platform.OS === "android" ? "10.0.2.2" : "localhost";
export const origin =
  process.env.EXPO_PUBLIC_API_URL?.trim() ||
  (__DEV__ ? "http://" + (host || fallback) + ":3000" : "");
