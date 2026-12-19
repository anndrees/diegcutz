// The video player, loaded only where this build of the app carries it (see lib/camera.ts).
import { requireOptionalNativeModule } from "expo";

type VideoPackage = typeof import("expo-video");

export const video: VideoPackage | null = requireOptionalNativeModule("ExpoVideo") ? (require("expo-video") as VideoPackage) : null;
