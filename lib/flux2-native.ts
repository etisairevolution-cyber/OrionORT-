import {
  NativeModule,
  requireOptionalNativeModule,
  type EventSubscription,
} from "expo";
import { Platform } from "react-native";

export type Flux2NativeProgress = {
  stage: string;
  completed: number;
  total: number;
  percent: number | null;
};

export type Flux2NativeStatus = {
  nativeLibraryLoaded: boolean;
  arm64Device: boolean;
  validated: boolean;
  enabled: boolean;
  device: string;
  reason: string;
};

type Flux2Events = {
  onProgress: (event: Flux2NativeProgress) => void;
};

interface Flux2NativeModule extends NativeModule<Flux2Events> {
  addListener(eventName: "onProgress", listener: Flux2Events["onProgress"]): EventSubscription;
  getRuntimeStatus(): Promise<Flux2NativeStatus>;
  initialize(diffusionPath: string, encoderPath: string, vaePath: string): Promise<void>;
  generate(
    prompt: string,
    width: number,
    height: number,
    steps: number,
    referenceUri: string | null,
  ): Promise<string>;
  startBackgroundGeneration(kind: "chat" | "image"): Promise<void>;
  finishBackgroundGeneration(kind: "chat" | "image", succeeded: boolean): Promise<void>;
  cancel(): void;
}

const nativeModule =
  Platform.OS === "android"
    ? requireOptionalNativeModule<Flux2NativeModule>("OrionFlux")
    : null;

export function isFlux2NativeModulePresent(): boolean {
  return nativeModule !== null;
}

export async function getFlux2NativeStatus(): Promise<Flux2NativeStatus> {
  if (!nativeModule) {
    return {
      nativeLibraryLoaded: false,
      arm64Device: false,
      validated: false,
      enabled: false,
      device: Platform.OS,
      reason:
        Platform.OS === "web"
          ? "La generazione FLUX.2 richiede una build Android nativa; la Preview Web non esegue moduli C++ locali."
          : "Il runtime FLUX.2 nativo non è disponibile su questa piattaforma.",
    };
  }
  return nativeModule.getRuntimeStatus();
}

export function subscribeToFlux2Progress(
  listener: (event: Flux2NativeProgress) => void,
): EventSubscription | null {
  return nativeModule?.addListener("onProgress", listener) ?? null;
}

export async function initializeFlux2Runtime(
  diffusionPath: string,
  encoderPath: string,
  vaePath: string,
): Promise<void> {
  if (!nativeModule) {
    throw new Error("Il modulo nativo FLUX.2 non è presente in questa build.");
  }
  await nativeModule.initialize(diffusionPath, encoderPath, vaePath);
}

export async function generateFlux2Image(input: {
  prompt: string;
  width?: number;
  height?: number;
  steps?: number;
  referenceUri?: string | null;
}): Promise<string> {
  if (!nativeModule) {
    throw new Error("Il modulo nativo FLUX.2 non è presente in questa build.");
  }
  return nativeModule.generate(
    input.prompt,
    input.width ?? 512,
    input.height ?? 512,
    input.steps ?? 4,
    input.referenceUri ?? null,
  );
}

export function cancelFlux2Generation(): void {
  nativeModule?.cancel();
}

export async function startBackgroundGeneration(
  kind: "chat" | "image",
): Promise<void> {
  if (!nativeModule) {
    throw new Error("Il servizio di generazione in background non è disponibile in questa build Android.");
  }
  await nativeModule.startBackgroundGeneration(kind);
}

export async function finishBackgroundGeneration(
  kind: "chat" | "image",
  succeeded: boolean,
): Promise<void> {
  if (!nativeModule) return;
  await nativeModule.finishBackgroundGeneration(kind, succeeded);
}
