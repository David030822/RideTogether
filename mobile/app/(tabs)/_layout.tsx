import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Tabs, router } from 'expo-router';
import { useContext, useEffect } from 'react';
import { rt } from '@/components/ridetogether-ui';
import { AuthContext } from '@/src/context/AuthContext';

export default function TabLayout() {
  const ctx = useContext(AuthContext);
  const isRestoring = ctx?.isRestoring ?? true;
  const token = ctx?.token ?? null;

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
        tabBarInactiveTintColor: rt.color.text3,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '800',
        },
        tabBarStyle: {
          backgroundColor: rt.color.surface,
          borderTopColor: rt.color.line,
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
          tabBarIcon: () => <MaterialIcons name="add" color={rt.color.white} size={28} />,
          tabBarLabelStyle: { display: 'none' },
          tabBarItemStyle: {
            alignItems: 'center',
            backgroundColor: rt.color.orange,
            borderRadius: 999,
            height: 56,
            justifyContent: 'center',
            marginTop: -22,
            maxWidth: 56,
            paddingBottom: 0,
            paddingTop: 0,
            width: 56,
          },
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
