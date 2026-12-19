// The camera, loaded only where this build of the app carries it: a build made before the scanner was added has no
// camera module, and importing it there would stop the app at launch.
import { requireOptionalNativeModule } from "expo";

type CameraPackage = typeof import("expo-camera");

export const camera: CameraPackage | null = requireOptionalNativeModule("ExpoCamera") ? (require("expo-camera") as CameraPackage) : null;
