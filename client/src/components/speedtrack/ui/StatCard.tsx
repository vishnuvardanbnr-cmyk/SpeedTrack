interface StatCardProps {
  value: string;
  label: string;
  color: string;
  progress?: number;
  id?: string;
  icon?: string;
  badge?: string;
  badgeColor?: string;
  gradient?: string;
  border?: string;
  layout?: "center" | "box";
}

export default function StatCard({ 
  value, 
  label, 
  color, 
  progress = 75, 
  id,
  icon,
  badge,
  badgeColor,
  gradient,
  border,
  layout = "center"
}: StatCardProps) {
  if (layout === "box") {
    return (
      <div className={`bg-gradient-to-br ${gradient} to-transparent rounded-2xl p-4 border ${border} hover-glow transition-all duration-300`}>
        {icon && badge && (
          <div className="flex items-center justify-between mb-2">
            <i className={`fas ${icon} ${color}`}></i>
            <div className={`text-xs ${badgeColor} px-2 py-1 rounded-full`}>
              {badge}
            </div>
          </div>
        )}
        <p className={`text-2xl font-bold ${color}`} id={id}>{value}</p>
        <p className="text-xs text-gray-400">{label}</p>
        <div className="mt-2 h-1.5 bg-gray-800/80 rounded-full overflow-hidden">
          <div
            className={`h-full ${progress === 100 ? 'bg-green-400' : 'gradient-animated'} transition-all duration-500`}
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="relative text-center p-4 bg-gray-800/50 rounded-xl border border-gray-700/50 hover-glow transition-all duration-300 group">
      {icon && (
        <div className={`absolute top-2 right-2 w-6 h-6 rounded-full ${color.replace('text-', 'bg-')}/10 flex items-center justify-center opacity-50 group-hover:opacity-100 transition-opacity`}>
          <i className={`fas ${icon} ${color} text-[10px]`}></i>
        </div>
      )}
      <div className={`text-xl font-orbitron font-bold ${color}`} id={id}>
        {value}
      </div>
      <p className="text-[10px] text-gray-400 mt-1">{label}</p>
      <div className="mt-2 h-1 bg-gray-700/50 rounded-full overflow-hidden">
        <div 
          className={`h-full ${progress === 100 ? 'bg-green-400' : 'gradient-animated'} transition-all duration-500`}
          style={{ width: `${Math.min(progress, 100)}%` }}
        />
      </div>
    </div>
  );
}
