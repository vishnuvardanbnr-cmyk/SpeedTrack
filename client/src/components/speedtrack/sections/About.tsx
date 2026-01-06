import IconCircle from "@/components/speedtrack/ui/IconCircle";
import FeatureCard from "@/components/speedtrack/ui/FeatureCard";

export default function About() {
  return (
    <section className="px-4 mb-6">
      <div className="text-center mb-4">
        <IconCircle size="lg" className="mx-auto mb-3">
          <i className="fas fa-flag-checkered text-xl text-neon-blue"></i>
        </IconCircle>
        <h2 className="text-xl font-orbitron font-bold mb-2">About SpeedTrack</h2>
        <p className="text-gray-400 text-xs leading-relaxed max-w-sm mx-auto">
          Revolutionizing DeFi with automated 2X multiplier pools powered by smart contract technology.
        </p>
      </div>

      <div className="space-y-2">
        <FeatureCard
          icon="fa-bolt"
          title="Lightning Fast"
          description="Pool cycles process in under 60 seconds with rapid reward distribution."
          gradient="from-neon-blue/10"
          iconColor="text-neon-blue"
        />
        <FeatureCard
          icon="fa-shield-alt"
          title="Guaranteed 2X"
          description="Every completed cycle guarantees 2X returns through proven smart contracts."
          gradient="from-electric-purple/10"
          iconColor="text-electric-purple"
        />
        <FeatureCard
          icon="fa-users"
          title="Community Powered"
          description="Join thousands who have multiplied investments in our transparent ecosystem."
          gradient="from-green-400/10"
          iconColor="text-green-400"
        />
      </div>
    </section>
  );
}
