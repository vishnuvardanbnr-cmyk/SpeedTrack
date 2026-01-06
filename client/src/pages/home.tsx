import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  TrendingUp,
  Users,
  Wallet,
  Shield,
  ArrowRight,
  Zap,
  RefreshCw,
  Gift,
  ChevronRight,
  Check,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const registerSchema = z.object({
  walletAddress: z.string().min(42, "Enter a valid wallet address").max(42),
  referralCode: z.string().min(1, "Referral code is required"),
  name: z.string().optional(),
  email: z.string().email("Enter a valid email").optional().or(z.literal("")),
});

type RegisterFormData = z.infer<typeof registerSchema>;

const features = [
  {
    icon: TrendingUp,
    title: "Investment Pools",
    description: "Invest in personal and global pools with 3x multiplier progression",
  },
  {
    icon: Users,
    title: "Referral System",
    description: "Earn up to 10 levels of referral income with attractive percentages",
  },
  {
    icon: RefreshCw,
    title: "Daily ROI",
    description: "Receive 0.3% daily ROI on your investments automatically",
  },
  {
    icon: Gift,
    title: "ST Token Rewards",
    description: "Get rewarded with ST tokens for every investment you make",
  },
];

const steps = [
  {
    step: 1,
    title: "Connect Wallet",
    description: "Connect your Web3 wallet to get started",
  },
  {
    step: 2,
    title: "Register & Activate",
    description: "Use a referral code and activate your account",
  },
  {
    step: 3,
    title: "Invest in Pools",
    description: "Choose pools and invest to start earning",
  },
  {
    step: 4,
    title: "Earn Returns",
    description: "Receive capital returns, ROI, and referral income",
  },
];

const stats = [
  { label: "Total Invested", value: "$2.5M+", suffix: "USDT" },
  { label: "Active Users", value: "12,500+", suffix: "" },
  { label: "Pools Completed", value: "850+", suffix: "" },
  { label: "Total Paid Out", value: "$1.8M+", suffix: "USDT" },
];

export default function Home() {
  const [showRegister, setShowRegister] = useState(false);
  const { toast } = useToast();
  
  const form = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      walletAddress: "",
      referralCode: "",
      name: "",
      email: "",
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: RegisterFormData) => {
      const response = await apiRequest("POST", "/api/users/register", data);
      return response;
    },
    onSuccess: () => {
      toast({
        title: "Registration Successful",
        description: "Welcome to SpeedTrack! You can now activate your account.",
      });
      setShowRegister(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Registration Failed",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: RegisterFormData) => {
    registerMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-md bg-primary">
              <Zap className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold">SpeedTrack</span>
          </div>
          
          <div className="flex items-center gap-2 flex-wrap">
            <ThemeToggle />
            <Link href="/dashboard">
              <Button variant="outline" data-testid="button-dashboard">
                Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="relative py-20 md:py-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-primary/5" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent opacity-50" />
        
        <div className="container mx-auto px-4 relative">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <Badge variant="secondary" className="px-4 py-1">
              Decentralized Investment Platform
            </Badge>
            
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight">
              Invest Smart, Earn Fast with{" "}
              <span className="text-primary">SpeedTrack</span>
            </h1>
            
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
              Join the next generation of decentralized investment pools. Earn daily ROI, 
              referral income, and ST token rewards all in one platform.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
              <Button
                size="lg"
                onClick={() => setShowRegister(true)}
                data-testid="button-get-started"
              >
                Get Started
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <Link href="/dashboard">
                <Button size="lg" variant="outline" data-testid="button-view-dashboard">
                  View Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 border-t bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
            {stats.map((stat, idx) => (
              <div key={idx} className="text-center" data-testid={`stat-${idx}`}>
                <p className="text-3xl md:text-4xl font-bold font-mono">{stat.value}</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {stat.label} {stat.suffix && <span className="text-primary">{stat.suffix}</span>}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Why Choose SpeedTrack?
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Our platform offers a unique combination of investment pools, referral rewards, 
              and tokenized earnings
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, idx) => (
              <Card key={idx} className="overflow-visible hover-elevate" data-testid={`feature-${idx}`}>
                <CardHeader>
                  <div className="p-3 rounded-md bg-primary/10 w-fit mb-4">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle className="text-lg">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              How It Works
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Get started in just a few simple steps
            </p>
          </div>
          
          <div className="max-w-4xl mx-auto">
            <div className="grid md:grid-cols-2 gap-6">
              {steps.map((item, idx) => (
                <div
                  key={idx}
                  className="flex gap-4 p-6 rounded-lg bg-card border"
                  data-testid={`step-${idx}`}
                >
                  <div className="flex-shrink-0 w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-lg">
                    {item.step}
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg mb-1">{item.title}</h3>
                    <p className="text-muted-foreground">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <Card className="max-w-lg mx-auto overflow-visible">
            <CardHeader className="text-center">
              <div className="mx-auto p-3 rounded-full bg-primary/10 w-fit mb-4">
                <Shield className="h-8 w-8 text-primary" />
              </div>
              <CardTitle className="text-2xl">Activation Levels</CardTitle>
              <CardDescription>
                Choose your activation level to unlock higher investment limits
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { level: 1, fee: 10, max: 500 },
                { level: 2, fee: 20, max: 1000 },
                { level: 3, fee: 30, max: 2000 },
                { level: 4, fee: 50, max: 5000 },
                { level: 5, fee: 100, max: 10000 },
              ].map((item) => (
                <div
                  key={item.level}
                  className="flex items-center gap-4 p-4 rounded-md bg-muted/50"
                  data-testid={`activation-level-${item.level}`}
                >
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-semibold text-primary">
                    {item.level}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Level {item.level}</p>
                    <p className="text-sm text-muted-foreground">
                      Max investment: ${item.max.toLocaleString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold font-mono">${item.fee}</p>
                    <p className="text-xs text-muted-foreground">USDT</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </section>

      {showRegister && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-md overflow-visible">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wallet className="h-5 w-5 text-primary" />
                Join SpeedTrack
              </CardTitle>
              <CardDescription>
                Enter your details to register with SpeedTrack
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="walletAddress"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Wallet Address</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="0x..."
                            className="font-mono"
                            {...field}
                            data-testid="input-wallet-address"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="referralCode"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Referral Code</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter referral code"
                            {...field}
                            data-testid="input-referral-code"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name (Optional)</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Your name"
                            {...field}
                            data-testid="input-name"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email (Optional)</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="your@email.com"
                            {...field}
                            data-testid="input-email"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="flex gap-2 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1"
                      onClick={() => setShowRegister(false)}
                      data-testid="button-cancel-register"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      className="flex-1"
                      disabled={registerMutation.isPending}
                      data-testid="button-submit-register"
                    >
                      {registerMutation.isPending ? "Registering..." : "Register"}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
      )}

      <footer className="py-12 border-t">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-md bg-primary">
                <Zap className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-bold">SpeedTrack</span>
            </div>
            
            <p className="text-sm text-muted-foreground text-center">
              Decentralized investment platform. Invest responsibly.
            </p>
            
            <div className="flex items-center gap-4">
              <Link href="/dashboard">
                <Button variant="link" size="sm">Dashboard</Button>
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
