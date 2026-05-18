import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Tabs, router } from 'expo-router';
import { useContext, useEffect } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { rt } from '@/components/ridetogether-ui';
import { AuthContext } from '@/src/context/AuthContext';
import { useTheme } from '@/src/context/ThemeContext';

function PlusTabButton({
  onPress,
  accessibilityState,
}: {
  onPress?: (e: any) => void;
  accessibilityState?: { selected?: boolean };
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Create ride"
      accessibilityState={accessibilityState}
      onPress={onPress}
      style={styles.plusWrap}
    >
      <View style={styles.plusInner}>
        <View style={styles.plusGlow} pointerEvents="none" />
        <View style={styles.plusButton}>
          <MaterialIcons name="add" color={rt.color.white} size={28} />
        </View>
      </View>
    </Pressable>
  );
}

export default function TabLayout() {
  const ctx = useContext(AuthContext);
  const isRestoring = ctx?.isRestoring ?? true;
  const token = ctx?.token ?? null;
  const { colors } = useTheme();

  useEffect(() => {
    if (!isRestoring && !token) {
      router.replace('/(auth)/login');
    }
  }, [isRestoring, token]);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: rt.color.orange,
        tabBarInactiveTintColor: colors.text3,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '800',
        },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          height: 82,
          paddingBottom: 18,
          paddingTop: 10,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <MaterialIcons name="home" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="map"
        options={{
          title: 'Map',
          tabBarIcon: ({ color, size }) => <MaterialIcons name="map" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: '',
          tabBarButton: (props) => (
            <PlusTabButton
              onPress={props.onPress}
              accessibilityState={props.accessibilityState as { selected?: boolean }}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="rides"
        options={{
          title: 'Rides',
          tabBarIcon: ({ color, size }) => <MaterialIcons name="format-list-bulleted" color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'You',
          tabBarIcon: ({ color, size }) => <MaterialIcons name="person" color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  plusWrap: {
    alignItems: 'center',
    flex: 1,
    height: '100%',
    justifyContent: 'center',
  },
  plusInner: {
    alignItems: 'center',
    height: 56,
    justifyContent: 'center',
    marginTop: -22,
    width: 56,
  },
  plusButton: {
    alignItems: 'center',
    backgroundColor: rt.color.orange,
    borderRadius: 28,
    height: 56,
    justifyContent: 'center',
    width: 56,
    ...Platform.select({
      ios: {
        shadowColor: rt.color.orange,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.45,
        shadowRadius: 14,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  plusGlow: {
    backgroundColor: rt.color.orange,
    borderRadius: 44,
    height: 88,
    opacity: 0.22,
    position: 'absolute',
    width: 88,
  },
});
