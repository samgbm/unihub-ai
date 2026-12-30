import { AccountProvider } from "@/components/AccountProvider";
import { AuthModal } from "@/components/AuthModal";
import { Directory } from "@/components/Directory";
import { Navbar } from "@/components/navbar";
import { ProfileEditor } from "@/components/ProfileEditor";
import { RequestsInbox } from "@/components/RequestsInbox";
import { TelemetryInspector } from "@/components/TelemetryInspector";

export default function Home() {
  return (
    <AccountProvider>
      <Navbar />
      <Directory />
      <RequestsInbox />
      <ProfileEditor />
      <AuthModal />
      <TelemetryInspector />
    </AccountProvider>
  );
}
