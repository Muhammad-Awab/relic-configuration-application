import { useContext } from 'react';
import { ShopContext } from './ShopContext';

// Custom hook to use shop context
export const useShop = () => {
  const context = useContext(ShopContext);
  if (!context) {
    throw new Error('useShop must be used within ShopProvider');
  }
  return context;
};

export default useShop;
