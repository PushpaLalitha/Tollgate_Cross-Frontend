'use client';

export default function ProfileCard({ 
  name, 
  email, 
  avatar = null,
  bio = null,
  stats = [],
  actions = null,
  size = 'md'
}) {
  const sizes = {
    sm: { card: 'p-4', avatar: 'w-16 h-16', name: 'text-lg', email: 'text-xs' },
    md: { card: 'p-6', avatar: 'w-20 h-20', name: 'text-xl', email: 'text-sm' },
    lg: { card: 'p-8', avatar: 'w-24 h-24', name: 'text-2xl', email: 'text-base' },
  };

  const sizeClass = sizes[size];

  return (
    <div className={`bg-white border border-zinc-200 rounded-xl ${sizeClass.card} shadow-md hover:shadow-lg transition-shadow`}>
      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div className={`${sizeClass.avatar} rounded-full bg-linear-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold shrink-0`}>
          {avatar || name.charAt(0).toUpperCase()}
        </div>
        
        {/* Info */}
        <div className="flex-1 min-w-0">
          <h3 className={`font-bold text-zinc-900 ${sizeClass.name} truncate`}>
            {name}
          </h3>
          <p className={`text-zinc-600 ${sizeClass.email} truncate`}>
            {email}
          </p>
          {bio && (
            <p className="text-sm text-zinc-600 mt-2 line-clamp-2">
              {bio}
            </p>
          )}
        </div>
      </div>

      {/* Stats */}
      {stats.length > 0 && (
        <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-zinc-200">
          {stats.map((stat, index) => (
            <div key={index} className="text-center">
              <p className="text-2xl font-bold text-zinc-900">{stat.value}</p>
              <p className="text-xs text-zinc-600 mt-1">{stat.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Actions */}
      {actions && (
        <div className="mt-6 pt-6 border-t border-zinc-200">
          {actions}
        </div>
      )}
    </div>
  );
}

