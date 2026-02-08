import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../constants/colors';
import { Badge as BadgeType } from '../../lib/rewards';

interface BadgeProps {
  badge: BadgeType;
  size?: 'small' | 'medium' | 'large';
  showDescription?: boolean;
}

export function Badge({ badge, size = 'medium', showDescription = false }: BadgeProps) {
  return (
    <View style={[styles.container, styles[`${size}Container`]]}>
      <View style={[styles.iconContainer, styles[`${size}IconContainer`]]}>
        <Text style={[styles.icon, styles[`${size}Icon`]]}>{badge.icon}</Text>
      </View>
      <View style={styles.textContainer}>
        <Text style={[styles.name, styles[`${size}Name`]]}>{badge.name}</Text>
        {showDescription && (
          <Text style={styles.description}>{badge.description}</Text>
        )}
      </View>
    </View>
  );
}

interface BadgeListProps {
  badges: BadgeType[];
  size?: 'small' | 'medium' | 'large';
}

export function BadgeList({ badges, size = 'small' }: BadgeListProps) {
  if (badges.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No badges earned yet</Text>
      </View>
    );
  }

  return (
    <View style={styles.listContainer}>
      {badges.map((badge) => (
        <Badge key={badge.id} badge={badge} size={size} />
      ))}
    </View>
  );
}

interface NewBadgeProps {
  badge: BadgeType;
}

export function NewBadgeEarned({ badge }: NewBadgeProps) {
  return (
    <View style={styles.newBadgeContainer}>
      <Text style={styles.newBadgeTitle}>Badge Earned!</Text>
      <View style={styles.newBadgeIconContainer}>
        <Text style={styles.newBadgeIcon}>{badge.icon}</Text>
      </View>
      <Text style={styles.newBadgeName}>{badge.name}</Text>
      <Text style={styles.newBadgeDescription}>{badge.description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 8,
  },
  smallContainer: {
    padding: 6,
  },
  mediumContainer: {
    padding: 10,
  },
  largeContainer: {
    padding: 14,
  },

  iconContainer: {
    borderRadius: 10,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallIconContainer: {
    width: 32,
    height: 32,
  },
  mediumIconContainer: {
    width: 40,
    height: 40,
  },
  largeIconContainer: {
    width: 56,
    height: 56,
  },

  icon: {},
  smallIcon: {
    fontSize: 18,
  },
  mediumIcon: {
    fontSize: 22,
  },
  largeIcon: {
    fontSize: 32,
  },

  textContainer: {
    marginLeft: 10,
    flex: 1,
  },

  name: {
    fontWeight: '600',
    color: colors.text,
  },
  smallName: {
    fontSize: 12,
  },
  mediumName: {
    fontSize: 14,
  },
  largeName: {
    fontSize: 18,
  },

  description: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },

  listContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  emptyContainer: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    color: colors.muted,
    fontSize: 14,
  },

  // New badge earned styles
  newBadgeContainer: {
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#fff',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  newBadgeTitle: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  newBadgeIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  newBadgeIcon: {
    fontSize: 40,
  },
  newBadgeName: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  newBadgeDescription: {
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
  },
});

export default Badge;
