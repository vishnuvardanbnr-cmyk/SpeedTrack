import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ActivationModal } from "@/components/activation-modal";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  User,
  Mail,
  Phone,
  Globe,
  Wallet,
  Zap,
  Shield,
  Save,
  ArrowUp,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { User as UserType, DashboardStats } from "@shared/schema";
import { ACTIVATION_FEES, MAX_INVESTMENTS } from "@shared/schema";

const profileSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  countryCode: z.string().optional(),
  mobileNumber: z.string().optional(),
});

type ProfileFormData = z.infer<typeof profileSchema>;

export default function ProfilePage() {
  const [showActivation, setShowActivation] = useState(false);
  const { toast } = useToast();

  const { data: user, isLoading: userLoading } = useQuery<UserType>({
    queryKey: ["/api/users/me"],
  });

  const { data: stats, isLoading: statsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/users/me/stats"],
  });

  const form = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || "",
      email: user?.email || "",
      countryCode: user?.countryCode || "",
      mobileNumber: user?.mobileNumber || "",
    },
    values: {
      name: user?.name || "",
      email: user?.email || "",
      countryCode: user?.countryCode || "",
      mobileNumber: user?.mobileNumber || "",
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: ProfileFormData) => {
      return await apiRequest("PATCH", "/api/users/me", data);
    },
    onSuccess: () => {
      toast({
        title: "Profile Updated",
        description: "Your profile has been saved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/users/me"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Update Failed",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    },
  });

  const activateMutation = useMutation({
    mutationFn: async (level: number) => {
      return await apiRequest("POST", "/api/users/activate", { level });
    },
    onSuccess: () => {
      toast({
        title: "Activation Successful",
        description: "Your account has been activated!",
      });
      setShowActivation(false);
      queryClient.invalidateQueries({ queryKey: ["/api/users/me"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users/me/stats"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Activation Failed",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ProfileFormData) => {
    updateProfileMutation.mutate(data);
  };

  const handleActivate = (level: number) => {
    activateMutation.mutate(level);
  };

  const isLoading = userLoading || statsLoading;

  const initials = user?.name
    ? user.name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : user?.walletAddress?.slice(2, 4).toUpperCase() || "??";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">Profile</h1>
        <p className="text-muted-foreground">
          Manage your account settings
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <Card className="overflow-visible">
            <CardHeader>
              <CardTitle className="text-lg">Personal Information</CardTitle>
              <CardDescription>
                Update your profile details
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="space-y-2">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                  ))}
                </div>
              ) : (
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input
                                placeholder="Your name"
                                className="pl-10"
                                {...field}
                                data-testid="input-profile-name"
                              />
                            </div>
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
                          <FormLabel>Email Address</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input
                                type="email"
                                placeholder="your@email.com"
                                className="pl-10"
                                {...field}
                                data-testid="input-profile-email"
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="countryCode"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Country Code</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                  placeholder="+1"
                                  className="pl-10"
                                  {...field}
                                  data-testid="input-profile-country"
                                />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="mobileNumber"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Mobile Number</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                  placeholder="1234567890"
                                  className="pl-10"
                                  {...field}
                                  data-testid="input-profile-phone"
                                />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <Button
                      type="submit"
                      disabled={updateProfileMutation.isPending}
                      data-testid="button-save-profile"
                    >
                      <Save className="mr-2 h-4 w-4" />
                      {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
                    </Button>
                  </form>
                </Form>
              )}
            </CardContent>
          </Card>

          <Card className="overflow-visible">
            <CardHeader>
              <CardTitle className="text-lg">Wallet Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4 p-4 rounded-md bg-muted/50">
                <div className="p-3 rounded-md bg-primary/10 flex-shrink-0">
                  <Wallet className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-muted-foreground">Connected Wallet</p>
                  <p className="font-mono text-sm truncate" data-testid="text-wallet-address">
                    {user?.walletAddress || "Not connected"}
                  </p>
                </div>
              </div>
              
              {user?.referrer && (
                <div className="flex items-center gap-4 p-4 rounded-md bg-muted/50">
                  <div className="p-3 rounded-md bg-purple-100 dark:bg-purple-900/30 flex-shrink-0">
                    <User className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-muted-foreground">Referrer</p>
                    <p className="font-mono text-sm truncate">
                      {user.referrer}
                    </p>
                  </div>
                  <Badge variant="outline">
                    {user.referrerType}
                  </Badge>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="overflow-visible">
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center">
                <Avatar className="h-20 w-20 mb-4">
                  <AvatarFallback className="bg-primary/10 text-primary text-2xl font-semibold">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <h3 className="text-xl font-semibold">{user?.name || "Anonymous"}</h3>
                <p className="text-sm text-muted-foreground font-mono mb-4">
                  {user?.walletAddress?.slice(0, 8)}...{user?.walletAddress?.slice(-6)}
                </p>
                <div className="flex gap-2 flex-wrap justify-center">
                  {user?.isActivated && (
                    <Badge>Level {user.activationLevel}</Badge>
                  )}
                  {user?.isRootLeader && (
                    <Badge variant="outline" className="border-amber-500 text-amber-600 dark:text-amber-400">
                      Root Leader
                    </Badge>
                  )}
                  {user?.profileCompleted && (
                    <Badge variant="secondary">Verified</Badge>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-visible">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Activation Level
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Current Level</span>
                <span className="font-semibold">
                  {user?.isActivated ? `Level ${user.activationLevel}` : "Not Activated"}
                </span>
              </div>
              
              {user?.isActivated && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Max Investment</span>
                  <span className="font-semibold font-mono">
                    ${MAX_INVESTMENTS[(user.activationLevel || 1) - 1]?.toLocaleString()}
                  </span>
                </div>
              )}

              <div className="space-y-2">
                {ACTIVATION_FEES.map((fee, idx) => {
                  const level = idx + 1;
                  const isActive = (user?.activationLevel || 0) >= level;
                  
                  return (
                    <div
                      key={level}
                      className={`flex items-center justify-between p-3 rounded-md ${
                        isActive ? "bg-green-100 dark:bg-green-900/30" : "bg-muted/50"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${
                          isActive
                            ? "bg-green-500 text-white"
                            : "bg-muted text-muted-foreground"
                        }`}>
                          {level}
                        </div>
                        <span className={isActive ? "text-green-700 dark:text-green-400" : ""}>
                          Level {level}
                        </span>
                      </div>
                      <span className={`font-mono text-sm ${isActive ? "text-green-700 dark:text-green-400" : "text-muted-foreground"}`}>
                        ${fee}
                      </span>
                    </div>
                  );
                })}
              </div>

              <Button
                className="w-full"
                onClick={() => setShowActivation(true)}
                disabled={user?.activationLevel === 5}
                data-testid="button-activate-upgrade"
              >
                {user?.isActivated ? (
                  <>
                    <ArrowUp className="mr-2 h-4 w-4" />
                    Upgrade Level
                  </>
                ) : (
                  <>
                    <Zap className="mr-2 h-4 w-4" />
                    Activate Now
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <ActivationModal
        open={showActivation}
        onClose={() => setShowActivation(false)}
        currentLevel={user?.activationLevel || 0}
        onActivate={handleActivate}
        isPending={activateMutation.isPending}
      />
    </div>
  );
}
