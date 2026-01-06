import { Switch, Route } from "wouter";
import { SidebarProvider, SidebarTrigger, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { WalletConnect } from "@/components/wallet-connect";
import { useState, useEffect } from "react";
import DashboardOverview from "./index";
import InvestPage from "./invest";
import PoolsPage from "./pools";
import ReferralsPage from "./referrals";
import TransactionsPage from "./transactions";
import ProfilePage from "./profile";

export default function DashboardLayout() {
  const [walletAddress, setWalletAddress] = useState<string | undefined>();

  useEffect(() => {
    // Check for stored wallet address
    const stored = localStorage.getItem("walletAddress");
    if (stored) {
      setWalletAddress(stored);
    }
  }, []);

  const handleConnect = () => {
    // Simulate wallet connection with a mock address
    const mockAddress = "0x" + Array.from({ length: 40 }, () => 
      Math.floor(Math.random() * 16).toString(16)
    ).join("");
    setWalletAddress(mockAddress);
    localStorage.setItem("walletAddress", mockAddress);
  };

  const handleDisconnect = () => {
    setWalletAddress(undefined);
    localStorage.removeItem("walletAddress");
  };

  const sidebarStyle = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={sidebarStyle as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <SidebarInset className="flex flex-col flex-1 overflow-hidden">
          <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-4 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <WalletConnect
                address={walletAddress}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
              />
            </div>
          </header>
          <main className="flex-1 overflow-y-auto p-4 md:p-6">
            <Switch>
              <Route path="/dashboard" component={DashboardOverview} />
              <Route path="/dashboard/invest" component={InvestPage} />
              <Route path="/dashboard/pools" component={PoolsPage} />
              <Route path="/dashboard/referrals" component={ReferralsPage} />
              <Route path="/dashboard/transactions" component={TransactionsPage} />
              <Route path="/dashboard/profile" component={ProfilePage} />
            </Switch>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
