
import React from 'react';

interface StatsCardProps {
  label: string;
  value: string | number;
  icon: string;
}

const StatsCard: React.FC<StatsCardProps> = ({ label, value, icon }) => {
  return (
    <div className="purple-section p-6 rounded-3xl transition-all hover:shadow-md hover:border-purple-300">
      <div className="flex justify-between items-start mb-4">
        <div className="w-12 h-12 rounded-xl bg-white/50 flex items-center justify-center text-purple-600 shadow-inner border border-purple-200">
          <i className={`fa-solid ${icon} text-xl`}></i>
        </div>
      </div>
      <h3 className="text-purple-600 text-xs font-bold uppercase tracking-widest">{label}</h3>
      <p className="text-2xl font-black text-purple-900 mt-1">{value}</p>
    </div>
  );
};

export default StatsCard;
