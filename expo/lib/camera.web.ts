// Quick view runs in a browser, where the camera package brings its own implementation.
import * as cameraPackage from "expo-camera";

export const camera: typeof cameraPackage | null = cameraPackage;
