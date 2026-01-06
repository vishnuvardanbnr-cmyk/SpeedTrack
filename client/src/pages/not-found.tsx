import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-dark-primary p-4">
      <Card className="w-full max-w-md bg-dark-primary/80 border-neon-blue/20">
        <CardContent className="pt-6">
          <div className="flex flex-col items-center gap-4 text-center">
            <AlertCircle className="h-12 w-12 text-neon-blue" />
            <h1 className="text-2xl font-bold font-orbitron text-white">404 Page Not Found</h1>
            <p className="text-sm text-gray-400">
              The page you're looking for doesn't exist or has been moved.
            </p>
            <Link href="/">
              <span className="mt-4 px-6 py-3 bg-gradient-to-r from-neon-blue to-electric-purple rounded-lg text-dark-primary font-semibold hover:opacity-90 transition-opacity cursor-pointer inline-block" data-testid="link-go-home">
                Return Home
              </span>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
