// app/hooks/useHeaderHeight.js
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Platform } from 'react-native';

export const useHeaderHeight = () => {
  const insets = useSafeAreaInsets();
  
  // Base header heights
  const baseHeaderHeight = Platform.OS === 'ios' ? 44 : 56;
  const statusBarHeight = insets.top;
  
  // Total header height including status bar
  const totalHeaderHeight = statusBarHeight + baseHeaderHeight;
  
  return {
    statusBarHeight,
    baseHeaderHeight,
    totalHeaderHeight,
    insets
  };
};