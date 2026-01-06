import { ReactNode } from "react";

interface FeatureCardProps {
  icon: string;
  title: string;
  description: string;
  gradient: string;
  iconColor: string;
}

export default function FeatureCard({ 
  icon, 
  title, 
  description, 
  gradient, 
  iconColor 
}: FeatureCardProps) {
  return (
    <div className={`bg-gradient-to-r ${gradient} to-transparent rounded-xl p-3 border border-gray-800/50`}>
      <div className="flex items-start gap-2.5">
        <div className={`w-7 h-7 rounded-lg ${gradient.replace('from-', 'bg-')}/20 flex items-center justify-center shrink-0`}>
          <i className={`fas ${icon} ${iconColor} text-xs`}></i>
        </div>
        <div>
          <h3 className="font-semibold text-xs mb-0.5">{title}</h3>
          <p className="text-[10px] text-gray-500 leading-relaxed">{description}</p>
        </div>
      </div>
    </div>
  );
}
