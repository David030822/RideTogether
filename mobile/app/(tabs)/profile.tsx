import { View, Text, Pressable, StyleSheet } from 'react-native';
import { jwtDecode } from 'jwt-decode';
import { useSession } from '@/src/context/AuthContext';

type JwtPayload = { email: string };

export default function ProfileScreen() {
  const { token, signOut } = useSession();

  // Defense-in-depth: although tabs route only mounts when token !== null
  // (guaranteed by app/index.tsx auth guard), guard against malformed JWTs.
  let email = '';
  if (token) {
    try {
      email = jwtDecode<JwtPayload>(token).email;
    } catch {
      email = '';
    }
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.label}>Signed in as</Text>
      <Text style={styles.email}>{email}</Text>
      <Pressable
        onPress={signOut}
        style={({ pressed }) => [styles.logoutButton, pressed && { opacity: 0.8 }]}
      >
        <Text style={styles.logoutText}>Log Out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#fff',
  },
  label: {
    fontSize: 16,
    color: '#687076',
    marginBottom: 4,
  },
  email: {
    fontSize: 16,
    color: '#11181C',
    marginBottom: 48,
  },
  logoutButton: {
    height: 48,
    backgroundColor: '#DC2626',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 280,
  },
  logoutText: {
    color: '#fff',
    fontSize: 16,
  },
});
