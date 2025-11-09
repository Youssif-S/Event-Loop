export default function DashboardCard({ title, description, icon: IconComponent, gradient, onClick }) {
  return (
    <div
      onClick={onClick}
      className={`bg-gradient-to-br ${gradient} rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer hover:scale-105 group`}
    >
      <div className="p-6 text-white">
        <IconComponent className="text-5xl mb-4 opacity-90 group-hover:scale-110 transition-transform" />
        <h3 className="text-xl font-bold mb-2">{title}</h3>
        <p className="text-white/90 text-sm">{description}</p>
      </div>
    </div>
  );
}