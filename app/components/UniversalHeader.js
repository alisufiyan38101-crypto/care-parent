// app/components/UniversalHeader.js
import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Platform
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/app/constants/colors';

export default function UniversalHeader({ 
  title, 
  showBack = false, 
  onBack, 
  rightComponent,
  subtitle,
  backgroundColor = Colors.white
}) {
  const insets = useSafeAreaInsets();
  
  // Dynamic top padding based on device (notch, dynamic island, status bar)
  const topPadding = Platform.OS === 'ios' ? insets.top + 12 : insets.top + 8;
  
  return (
    <View style={[
      styles.header,
      { 
        paddingTop: topPadding,
        backgroundColor: backgroundColor,
      }
    ]}>
      <View style={styles.content}>
        {showBack && (
          <TouchableOpacity onPress={onBack} style={styles.backButton} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={24} color={Colors.textDark} />
          </TouchableOpacity>
        )}
        
        <View style={[styles.titleContainer, !showBack && { marginLeft: 0 }]}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          {subtitle && <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>}
        </View>
        
        {rightComponent && (
          <View style={styles.rightContainer}>
            {rightComponent}
          </View>
        )}
        
        {/* Placeholder to maintain centering when only back button exists */}
        {showBack && !rightComponent && <View style={styles.rightPlaceholder} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
    minHeight: 50,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
    marginRight: 12,
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textDark,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textLight,
    marginTop: 2,
  },
  rightContainer: {
    marginLeft: 12,
  },
  rightPlaceholder: {
    width: 40,
  },
});