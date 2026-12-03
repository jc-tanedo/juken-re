import React from 'react';
import PropTypes from 'prop-types';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import theme from 'src/common/theme';
import useColorScheme from 'src/hooks/useColorScheme';

export const UNDO_SNACKBAR_HEIGHT = 44;
export const UNDO_SNACKBAR_LANE = 52; // 44dp bar + 8dp clearance above it

const UndoSnackbar = ({ visible, label = 'Review recorded', onUndo }) => {
  const colors = theme[useColorScheme()];
  if (!visible) return null;

  return (
    <View pointerEvents="box-none" style={styles.overlay}>
      <View
        style={[
          styles.bar,
          { backgroundColor: colors.inverseSurface },
          theme.elevation.level3,
        ]}
      >
        <Text numberOfLines={1} style={[theme.type.bodyMedium, styles.label, { color: colors.inverseOnSurface }]}>
          {label}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Undo last review"
          hitSlop={6}
          onPress={onUndo}
          android_ripple={{ color: colors.ripple, borderless: true }}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <Text style={[theme.type.labelLarge, { color: colors.inversePrimary }]}>
            Undo
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

UndoSnackbar.propTypes = {
  visible: PropTypes.bool,
  label: PropTypes.string,
  onUndo: PropTypes.func,
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    zIndex: 50,
  },
  bar: {
    width: '100%',
    maxWidth: 480,
    minHeight: UNDO_SNACKBAR_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingLeft: 16,
    paddingRight: 8,
    paddingVertical: 6,
    borderRadius: theme.shape.medium,
  },
  label: {
    flex: 1,
  },
  action: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: theme.shape.full,
  },
  pressed: {
    opacity: 0.72,
  },
});

export default UndoSnackbar;
