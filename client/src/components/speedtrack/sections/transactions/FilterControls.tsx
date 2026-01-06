

interface FilterControlsProps {
  filters: {
    type: string;
  };
  setFilters: (filters: any) => void;
}

export default function FilterControls({ filters, setFilters }: FilterControlsProps) {
  return (
    <section className="px-4 mb-6">
      <div className="bg-gradient-to-r from-gray-900 to-gray-800 rounded-2xl p-4 border border-gray-700">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-orbitron font-semibold text-sm">Filter by Type</h3>
          {filters.type !== "all" && (
            <button
              onClick={() => setFilters({ type: "all" })}
              className="text-xs text-neon-blue hover:text-electric-purple transition-colors"
            >
              Clear
            </button>
          )}
        </div>

        <div className="relative">
          <select
            value={filters.type}
            onChange={(e) => setFilters({ type: e.target.value })}
            className="w-full bg-gray-800 border border-gray-600 rounded-xl px-3 py-2.5 text-sm text-white focus:border-neon-blue focus:outline-none appearance-none"
            data-testid="select-transaction-type"
          >
            <option value="all">All Types</option>
            <option value="investment">Pool Investment</option>
            <option value="capital_return">Capital Return</option>
            <option value="level_income">Level Income</option>
            <option value="roi_claim">ROI Claim</option>
            <option value="activation">Activation</option>
          </select>
          <i className="fas fa-chevron-down absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none"></i>
        </div>
      </div>
    </section>
  );
}
