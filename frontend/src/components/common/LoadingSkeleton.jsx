export const ProductCardSkeleton = () => (
  <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden animate-pulse">
    <div className="aspect-[4/3] bg-slate-200" />
    <div className="p-4 space-y-3">
      <div className="flex justify-between">
        <div className="h-3 w-20 bg-slate-200 rounded" />
        <div className="h-3 w-14 bg-slate-200 rounded" />
      </div>
      <div className="h-4 w-4/5 bg-slate-200 rounded" />
      <div className="h-3 w-24 bg-slate-200 rounded" />
      <div className="flex justify-between items-center pt-2">
        <div className="h-5 w-20 bg-slate-200 rounded" />
        <div className="h-8 w-16 bg-slate-200 rounded-xl" />
      </div>
    </div>
  </div>
);

export const PageSpinner = ({ label = 'Loading...' }) => (
  <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3 text-slate-500">
    <div className="w-8 h-8 border-2 border-[#4F46E5] border-t-transparent rounded-full animate-spin" />
    <span className="text-sm font-medium">{label}</span>
  </div>
);
