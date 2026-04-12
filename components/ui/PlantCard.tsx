import { Colors, HealthColors } from '@/constants/Colors';
import { BorderRadius, Spacing } from '@/constants/Spacing';
import { Typography } from '@/constants/Typography';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, useColorScheme, View } from 'react-native';

interface PlantCardProps {
  id: string;
  name: string;
  species?: string;
  location?: string;
  imageUrl?: string;
  healthScore?: number;
  variant?: 'horizontal' | 'grid';
}

export default function PlantCard({ 
  id, 
  name, 
  species, 
  location, 
  imageUrl, 
  healthScore,
  variant = 'grid',
}: PlantCardProps) {
  const router = useRouter();
  const colorScheme = useColorScheme();
  const colors = colorScheme === 'dark' ? Colors.dark : Colors.light;
  const statusColor = healthScore ? HealthColors.getColor(healthScore) : Colors.light.textSecondary;
  const [imageError, setImageError] = useState(false);

  const handlePress = () => {
    router.push(`/plant/${id}`);
  };

  const renderPlaceholder = (size: number) => (
    <View style={[styles.placeholder, { width: size, height: size, backgroundColor: colors.border }]}>
      <Ionicons name="leaf" size={size * 0.4} color={Colors.primary} />
    </View>
  );

  const renderImage = (style: any, size?: number) => {
    if (!imageUrl || imageError) {
      return renderPlaceholder(size || 150);
    }
    
    return (
      <Image 
        source={{ uri: imageUrl }} 
        style={style}
        onError={() => setImageError(true)}
        resizeMode="cover"
      />
    );
  };

  if (variant === 'horizontal') {
    return (
      <TouchableOpacity 
        style={[styles.horizontalContainer, { backgroundColor: colors.surface }]}
        onPress={handlePress}
        activeOpacity={0.7}
      >
        {!imageUrl || imageError ? (
          <View style={[styles.horizontalPlaceholder, { backgroundColor: colors.border }]}>
            <Ionicons name="leaf" size={28} color={Colors.primary} />
          </View>
        ) : (
          <Image 
            source={{ uri: imageUrl }} 
            style={styles.horizontalImage}
            onError={() => setImageError(true)}
            resizeMode="cover"
          />
        )}
        <View style={styles.horizontalContent}>
          <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{name}</Text>
          <Text style={[styles.species, { color: colors.textSecondary }]} numberOfLines={1}>
            {species || location}
          </Text>
        </View>
        {healthScore !== undefined && (
          <View style={[styles.scoreBadge, { backgroundColor: statusColor }]}>
            <Text style={styles.scoreText}>{healthScore}%</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity 
      style={[styles.gridContainer, { backgroundColor: colors.surface }]}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <View style={styles.imageContainer}>
        {!imageUrl || imageError ? (
          <View style={[styles.gridPlaceholder, { backgroundColor: colors.border }]}>
            <Ionicons name="leaf" size={48} color={Colors.primary} />
          </View>
        ) : (
          <Image 
            source={{ uri: imageUrl }} 
            style={styles.gridImage}
            onError={() => setImageError(true)}
            resizeMode="cover"
          />
        )}
        {healthScore !== undefined && (
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
        )}
      </View>
      <View style={styles.gridContent}>
        <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>{name}</Text>
        <Text style={[styles.location, { color: Colors.primary }]} numberOfLines={1}>
          {location || species}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  // Grid variant
  gridContainer: {
    borderRadius: BorderRadius.md,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  imageContainer: {
    aspectRatio: 1,
    position: 'relative',
  },
  gridImage: {
    width: '100%',
    height: '100%',
  },
  gridPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusDot: {
    position: 'absolute',
    top: Spacing.sm,
    right: Spacing.sm,
    width: 12,
    height: 12,
    borderRadius: BorderRadius.full,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  gridContent: {
    padding: Spacing.sm,
  },
  
  // Horizontal variant
  horizontalContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    gap: Spacing.md,
  },
  horizontalImage: {
    width: 72,
    height: 72,
    borderRadius: BorderRadius.md,
  },
  horizontalPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: BorderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  horizontalContent: {
    flex: 1,
  },
  
  // Shared
  placeholder: {
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: BorderRadius.md,
  },
  name: {
    ...Typography.body,
    fontFamily: 'Inter-SemiBold',
  },
  species: {
    ...Typography.bodySmall,
  },
  location: {
    ...Typography.caption,
    fontFamily: 'Inter-Medium',
  },
  scoreBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  scoreText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: 'Inter-Bold',
  },
});