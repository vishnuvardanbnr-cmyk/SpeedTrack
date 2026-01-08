import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Web3Provider } from "@/lib/web3/Web3Context";
import Home from "@/pages/home";
import Dashboard from "@/pages/dashboard";
import Profile from "@/pages/profile";
import Wallet from "@/pages/wallet";
import Referral from "@/pages/referral";
import Income from "@/pages/income";
import Trade from "@/pages/trade";
import Activate from "@/pages/activate";
import Transactions from "@/pages/transactions";
import RefRedirect from "@/pages/ref-redirect";
import Funds from "@/pages/funds";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/ref/:code" component={RefRedirect} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/profile" component={Profile} />
      <Route path="/wallet" component={Wallet} />
      <Route path="/referral" component={Referral} />
      <Route path="/income" component={Income} />
      <Route path="/trade" component={Trade} />
      <Route path="/activate" component={Activate} />
      <Route path="/transactions" component={Transactions} />
      <Route path="/funds" component={Funds} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Web3Provider>
          <div className="min-h-screen bg-dark-primary text-white font-poppins">
            <Router />
          </div>
          <Toaster />
        </Web3Provider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
