import React from 'react';
import {
  BookOpen,
  Gem,
  HeartPulse,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Store,
  Utensils,
  Wrench,
} from 'lucide-react';

interface CategoryIconProps {
  iconKey: string;
  className?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({ iconKey, className = 'w-5 h-5' }) => {
  switch (iconKey) {
    case 'shirt':
      return <Shirt className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'utensils':
      return <Utensils className={className} />;
    case 'shopping-basket':
      return <ShoppingBasket className={className} />;
    case 'smartphone':
      return <Smartphone className={className} />;
    case 'wrench':
      return <Wrench className={className} />;
    case 'book-open':
      return <BookOpen className={className} />;
    case 'heart-pulse':
      return <HeartPulse className={className} />;
    case 'gem':
      return <Gem className={className} />;
    default:
      return <Store className={className} />;
  }
};
