import { Colors } from '@/constants/Colors';
import { BorderRadius, Spacing } from '@/constants/Spacing';
import { Typography } from '@/constants/Typography';
import { RateLimitError } from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
    Modal,
    StyleSheet,
    Text,
    TouchableOpacity,
    useColorScheme,
    View,
} from 'react-native';

interface RateLimitModalProps {
  visible: boolean;
  onClose: () => void;
  rateLimitInfo: RateLimitError | null;
}

export default function RateLimitModal({ visible, onClose, rateLimitInfo }: RateLimitModalProps) {
  const colorScheme = useColorScheme();
  const colors = colorScheme === 'dark' ? Colors.dark : Colors.light;

  if (!rateLimitInfo) return null;

  // Calculate time until reset
  const getTimeUntilReset = () => {
    if (!rateLimitInfo.reset_at) return 'soon';
    
    const resetTime = new Date(rateLimitInfo.reset_at);
    const now = new Date();
    const diffMs = resetTime.getTime() - now.getTime();
    
    if (diffMs <= 0) return 'now';
    
    const diffMins = Math.ceil(diffMs / 60000);
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''}`;
    
    const diffHours = Math.ceil(diffMins / 60);
    return `${diffHours} hour${diffHours > 1 ? 's' : ''}`;
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: colors.surface }]}>
          {/* Icon */}
          <View style={styles.iconContainer}>
            <Ionicons name="time-outline" size={48} color={Colors.warning} />
          </View>

          {/* Title */}
          <Text style={[styles.title, { color: colors.text }]}>
            Limit Reached
          </Text>

          {/* Message */}
          <Text style={[styles.message, { color: colors.textSecondary }]}>
            {rateLimitInfo.message}
          </Text>

          {/* Usage Info */}
          <View style={[styles.usageContainer, { backgroundColor: colors.background }]}>
            <Text style={[styles.usageText, { color: colors.text }]}>
              {rateLimitInfo.used} / {rateLimitInfo.limit} {rateLimitInfo.friendly_name} used
            </Text>
            <Text style={[styles.resetText, { color: colors.textSecondary }]}>
              Resets in {getTimeUntilReset()}
            </Text>
          </View>

          {/* Close Button */}
          <TouchableOpacity
            style={styles.closeButton}
            onPress={onClose}
            activeOpacity={0.8}
          >
            <Text style={styles.closeButtonText}>Got it</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  container: {
    width: '100%',
    maxWidth: 340,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xl,
    alignItems: 'center',
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    ...Typography.h2,
    marginBottom: Spacing.sm,
    textAlign: 'center',
  },
  message: {
    ...Typography.body,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  usageContainer: {
    width: '100%',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  usageText: {
    ...Typography.body,
    fontFamily: 'Inter-SemiBold',
  },
  resetText: {
    ...Typography.caption,
    marginTop: Spacing.xs,
  },
  closeButton: {
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.md,
    width: '100%',
  },
  closeButtonText: {
    color: '#FFFFFF',
    ...Typography.button,
    textAlign: 'center',
  },
});