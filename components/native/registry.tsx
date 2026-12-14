import type { ComponentType } from "react";
import type { NativePageProps } from "./types";
import { HomePage } from "./HomePage";
import { AboutPage } from "./AboutPage";
import { HandSynthesizerPage } from "./HandSynthesizerPage";
import { GestureChartPage } from "./GestureChartPage";
import { GestureSynthTutorialPage } from "./GestureSynthTutorialPage";
import { PricingPage } from "./PricingPage";
import { AccountPage } from "./AccountPage";
import { ContactPage } from "./ContactPage";
import { FeedbackPage } from "./FeedbackPage";
import { LegalPage } from "./LegalPage";

export type { NativePageProps } from "./types";

export const nativeRoutes: Record<string, ComponentType<NativePageProps>> = {
  "/": HomePage,
  "/about": AboutPage,
  "/hand-synthesizer": HandSynthesizerPage,
  "/gesture-synth-tutorial": GestureSynthTutorialPage,
  "/gesture-chart": GestureChartPage,
  "/pricing": PricingPage,
  "/account": AccountPage,
  "/contact": ContactPage,
  "/feedback": FeedbackPage,
  "/privacy": LegalPage,
  "/terms": LegalPage,
  "/refund": LegalPage,
};

export function nativePage(route: string): ComponentType<NativePageProps> | undefined {
  return nativeRoutes[route];
}
