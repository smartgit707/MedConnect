import React from 'react';

const Skeleton = ({ className = '' }) => {
  return (
    <div className={`animate-pulse bg-dark-surface/50 border border-dark-border/20 ${className}`}></div>
  );
};

export default Skeleton;
