import React from 'react';

interface ContinuousSatinBackgroundProps {
  children: React.ReactNode;
}

/**
 * Renders the solid #f9d6a5 background continuing seamlessly from the hero
 * banner down through all post-hero sections and the footer.
 */
export const ContinuousSatinBackground: React.FC<ContinuousSatinBackgroundProps> = ({
  children,
}) => {
  return (
    <div className="relative w-full overflow-x-clip bg-[#fcead4]">
      <div className="relative z-10 w-full">{children}</div>
    </div>
  );
};
