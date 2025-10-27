const Avatar = ({ src, alt, size = 'md', online = false, className = '' }) => {
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16'
  };

  return (
    <div className={`relative ${className}`}>
      <img
        src={src || 'https://via.placeholder.com/150'}
        alt={alt || 'Avatar'}
        className={`${sizeClasses[size]} rounded-full object-cover border-2 border-gray-200`}
      />
      {online && (
        <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></span>
      )}
    </div>
  );
};

export default Avatar;