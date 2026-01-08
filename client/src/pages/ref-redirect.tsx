import { useEffect } from "react";
import { useParams, useLocation } from "wouter";

export default function RefRedirect() {
  const params = useParams<{ code: string }>();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (params.code) {
      // Use pendingReferralCode - this is what home.tsx reads
      localStorage.setItem("pendingReferralCode", params.code);
      console.log("✅ Referral code saved from /ref/ path:", params.code);
    }
    // Redirect to home with query param as backup
    window.location.href = `/?ref=${params.code}`;
  }, [params.code]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin w-8 h-8 border-2 border-neon-blue border-t-transparent rounded-full mx-auto mb-4"></div>
        <p className="text-gray-400">Redirecting...</p>
      </div>
    </div>
  );
}
