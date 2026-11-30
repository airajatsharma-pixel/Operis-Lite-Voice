import { VoiceFirstView } from "@/components/voice-first/voice-first-view";
import { createPageMetadata } from "@/lib/seo/create-page-metadata";

export const metadata = createPageMetadata({
  title: "Voice Assistant",
  description: "Voice-first Operis for the operating room — talk to get work done.",
  path: "/voice",
});

export default function VoiceFirstPage() {
  return <VoiceFirstView />;
}
