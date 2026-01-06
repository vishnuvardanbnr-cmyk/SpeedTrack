import IconCircle from "@/components/speedtrack/ui/IconCircle";
import FeatureCard from "@/components/speedtrack/ui/FeatureCard";

export default function About() {
  return (
    <section className="px-4 mb-6">
      <div className="text-center mb-4">
        <IconCircle size="lg" className="mx-auto mb-3">
          <i className="fas fa-flag-checkered text-xl text-neon-blue"></i>
        </IconCircle>
        <h2 className="text-xl font-orbitron font-bold mb-2">Why SpeedTrack?</h2>
        <p className="text-gray-400 text-xs leading-relaxed max-w-sm mx-auto">
          Experience the future of decentralized finance with automated investment pools and guaranteed smart contract execution.
        </p>
      </div>

      <div className="space-y-2">
        <FeatureCard
          icon="fa-bolt"
          title="Lightning Fast Execution"
          description="Pool cycles complete rapidly with instant reward distribution to your wallet."
          gradient="from-neon-blue/10"
          iconColor="text-neon-blue"
        />
        <FeatureCard
          icon="fa-shield-alt"
          title="Smart Contract Security"
          description="Immutable code ensures your investments are protected by blockchain technology."
          gradient="from-electric-purple/10"
          iconColor="text-electric-purple"
        />
        <FeatureCard
          icon="fa-chart-line"
          title="Maximized Returns"
          description="Optimized pool algorithms designed to deliver consistent, profitable outcomes."
          gradient="from-green-400/10"
          iconColor="text-green-400"
        />
      </div>
    </section>
  );
}
