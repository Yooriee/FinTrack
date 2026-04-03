import React from 'react';
import { 
  Utensils, Home, Car, Receipt, Tv, ShoppingBag, HeartPulse, 
  GraduationCap, Briefcase, Laptop, TrendingUp, Gift, 
  ShieldCheck, Landmark, Repeat, Plane, Dog, PiggyBank, 
  User, Phone, MoreHorizontal, Coffee, ShoppingCart, 
  Fuel, Wifi, Dumbbell, Package, Zap, Droplets, CreditCard
} from 'lucide-react';

export const getCategoryIcon = (category: string, className: string = "w-5 h-5") => {
  const iconProps = { className };
  const cat = category.toLowerCase();
  
  // Food & Dining
  if (cat.includes('coffee') || cat.includes('starbucks') || cat.includes('cafe')) return <Coffee {...iconProps} />;
  if (cat.includes('food') || cat.includes('restaurant') || cat.includes('dining') || cat.includes('lunch') || cat.includes('dinner')) return <Utensils {...iconProps} />;
  if (cat.includes('grocery') || cat.includes('market') || cat.includes('supermarket')) return <ShoppingCart {...iconProps} />;
  
  // Housing & Bills
  if (cat.includes('rent') || cat.includes('mortgage') || cat.includes('housing') || cat.includes('home')) return <Home {...iconProps} />;
  if (cat.includes('electricity') || cat.includes('zap') || cat.includes('power')) return <Zap {...iconProps} />;
  if (cat.includes('water') || cat.includes('droplets')) return <Droplets {...iconProps} />;
  if (cat.includes('internet') || cat.includes('wifi') || cat.includes('broadband')) return <Wifi {...iconProps} />;
  if (cat.includes('phone') || cat.includes('mobile') || cat.includes('data')) return <Phone {...iconProps} />;
  if (cat.includes('bill') || cat.includes('utility') || cat.includes('receipt')) return <Receipt {...iconProps} />;
  
  // Transport
  if (cat.includes('gas') || cat.includes('fuel')) return <Fuel {...iconProps} />;
  if (cat.includes('transport') || cat.includes('car') || cat.includes('uber') || cat.includes('taxi') || cat.includes('bus') || cat.includes('train')) return <Car {...iconProps} />;
  
  // Shopping & Entertainment
  if (cat.includes('amazon') || cat.includes('ebay') || cat.includes('package') || cat.includes('delivery')) return <Package {...iconProps} />;
  if (cat.includes('shopping') || cat.includes('cloth') || cat.includes('store') || cat.includes('mall')) return <ShoppingBag {...iconProps} />;
  if (cat.includes('entertainment') || cat.includes('movie') || cat.includes('game') || cat.includes('netflix') || cat.includes('cinema')) return <Tv {...iconProps} />;
  
  // Health & Personal
  if (cat.includes('gym') || cat.includes('fitness') || cat.includes('workout') || cat.includes('dumbbell')) return <Dumbbell {...iconProps} />;
  if (cat.includes('health') || cat.includes('medical') || cat.includes('doctor') || cat.includes('pharmacy')) return <HeartPulse {...iconProps} />;
  if (cat.includes('personal') || cat.includes('self') || cat.includes('beauty') || cat.includes('care')) return <User {...iconProps} />;
  
  // Work & Finance
  if (cat.includes('salary') || cat.includes('wage') || cat.includes('paycheck') || cat.includes('income')) return <Briefcase {...iconProps} />;
  if (cat.includes('freelance') || cat.includes('project') || cat.includes('gig') || cat.includes('work')) return <Laptop {...iconProps} />;
  if (cat.includes('investment') || cat.includes('stock') || cat.includes('crypto') || cat.includes('dividend') || cat.includes('trading')) return <TrendingUp {...iconProps} />;
  if (cat.includes('saving') || cat.includes('piggy')) return <PiggyBank {...iconProps} />;
  if (cat.includes('tax') || cat.includes('government') || cat.includes('irs') || cat.includes('landmark')) return <Landmark {...iconProps} />;
  if (cat.includes('insurance')) return <ShieldCheck {...iconProps} />;
  if (cat.includes('credit') || cat.includes('card') || cat.includes('loan')) return <CreditCard {...iconProps} />;
  
  // Others
  if (cat.includes('education') || cat.includes('school') || cat.includes('course') || cat.includes('book') || cat.includes('university')) return <GraduationCap {...iconProps} />;
  if (cat.includes('gift') || cat.includes('donation') || cat.includes('charity') || cat.includes('present')) return <Gift {...iconProps} />;
  if (cat.includes('subscription') || cat.includes('membership') || cat.includes('recurring')) return <Repeat {...iconProps} />;
  if (cat.includes('travel') || cat.includes('flight') || cat.includes('hotel') || cat.includes('vacation') || cat.includes('plane')) return <Plane {...iconProps} />;
  if (cat.includes('pet') || cat.includes('dog') || cat.includes('cat')) return <Dog {...iconProps} />;
  
  return <MoreHorizontal {...iconProps} />;
};

export const getCategoryColor = (category: string) => {
  const cat = category.toLowerCase();
  
  if (cat.includes('food') || cat.includes('restaurant') || cat.includes('cafe') || cat.includes('dining') || cat.includes('coffee')) return 'neon-cyan';
  if (cat.includes('rent') || cat.includes('mortgage') || cat.includes('housing') || cat.includes('home')) return 'neon-purple';
  if (cat.includes('transport') || cat.includes('car') || cat.includes('fuel') || cat.includes('gas') || cat.includes('uber') || cat.includes('taxi') || cat.includes('bus') || cat.includes('train')) return 'neon-cyan';
  if (cat.includes('bill') || cat.includes('utility') || cat.includes('electricity') || cat.includes('water') || cat.includes('zap') || cat.includes('droplets')) return 'neon-pink';
  if (cat.includes('entertainment') || cat.includes('movie') || cat.includes('game') || cat.includes('netflix') || cat.includes('cinema')) return 'neon-purple';
  if (cat.includes('shopping') || cat.includes('cloth') || cat.includes('store') || cat.includes('mall')) return 'neon-cyan';
  if (cat.includes('health') || cat.includes('medical') || cat.includes('doctor') || cat.includes('pharmacy') || cat.includes('fitness') || cat.includes('gym')) return 'neon-green';
  if (cat.includes('education') || cat.includes('school') || cat.includes('course') || cat.includes('book') || cat.includes('university')) return 'neon-purple';
  if (cat.includes('salary') || cat.includes('wage') || cat.includes('paycheck') || cat.includes('income')) return 'neon-green';
  if (cat.includes('freelance') || cat.includes('project') || cat.includes('gig') || cat.includes('work')) return 'neon-cyan';
  if (cat.includes('investment') || cat.includes('stock') || cat.includes('crypto') || cat.includes('dividend') || cat.includes('trading')) return 'neon-green';
  if (cat.includes('gift') || cat.includes('donation') || cat.includes('charity') || cat.includes('present')) return 'neon-pink';
  if (cat.includes('insurance')) return 'neon-cyan';
  if (cat.includes('tax') || cat.includes('government') || cat.includes('irs')) return 'neon-pink';
  if (cat.includes('subscription') || cat.includes('membership') || cat.includes('recurring')) return 'neon-purple';
  if (cat.includes('travel') || cat.includes('flight') || cat.includes('hotel') || cat.includes('vacation') || cat.includes('plane')) return 'neon-cyan';
  if (cat.includes('pet') || cat.includes('dog') || cat.includes('cat')) return 'neon-pink';
  if (cat.includes('saving') || cat.includes('piggy')) return 'neon-green';
  if (cat.includes('personal') || cat.includes('self') || cat.includes('beauty') || cat.includes('care')) return 'neon-purple';
  if (cat.includes('phone') || cat.includes('internet') || cat.includes('mobile') || cat.includes('data')) return 'neon-cyan';
  if (cat.includes('amazon') || cat.includes('ebay') || cat.includes('package') || cat.includes('delivery')) return 'neon-orange';
  if (cat.includes('credit') || cat.includes('card') || cat.includes('loan')) return 'neon-blue';
  
  return 'gray-500';
};
