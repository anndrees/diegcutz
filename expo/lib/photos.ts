// The photo picker, loaded only where this build of the app carries it (see lib/camera.ts).
import { requireOptionalNativeModule } from "expo";

type PickerPackage = typeof import("expo-image-picker");

export const photos: PickerPackage | null = requireOptionalNativeModule("ExponentImagePicker") ? (require("expo-image-picker") as PickerPackage) : null;
