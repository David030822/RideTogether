import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Display, Label, Logo, PhotoBlock, PrimaryButton, rt } from '@/components/ridetogether-ui';
import { RtColors, useTheme } from '@/src/context/ThemeContext';

export default function SplashScreen() {
  const { colors, dark } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <View style={styles.screen}>
      <PhotoBlock seed={0} label="DOLOMITES / 06:42" />
      <View style={styles.overlay} />
      <View style={styles.brandRow}>
        <Logo light size={16} />
        <Text style={styles.version}>v1.0</Text>
      </View>
      <View style={styles.coords}>
        <Text style={styles.coordText}>46.4102 N</Text>
        <Text style={styles.coordText}>11.8440 E</Text>
        <Text style={styles.ridersText}>1,284 RIDERS NEARBY</Text>
      </View>
      <View style={styles.copy}>
        <Label color={rt.color.orange}>Find your peloton</Label>
        <Display size="xl" light>Never ride alone again.</Display>
        <Text style={styles.subcopy}>
          Discover rides happening near you. Join in seconds. Drop the solo grind.
        </Text>
      </View>
      <View style={styles.ctas}>
        <PrimaryButton onPress={() => router.push('/(auth)/register')}>Get started</PrimaryButton>
        <Text style={styles.loginLink} onPress={() => router.push('/(auth)/login')}>
          I already have an account
        </Text>
      </View>
    </View>
  );
}

function makeStyles(colors: RtColors) {
  return StyleSheet.create({
    screen: {
      backgroundColor: colors.featureBg,
      flex: 1,
      position: 'relative',
    },
    overlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(11,11,12,0.5)',
    },
    brandRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      left: 24,
      position: 'absolute',
      right: 24,
      top: 78,
    },
    version: {
      color: 'rgba(255,255,255,0.55)',
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 1.2,
    },
    coords: {
      left: 24,
      position: 'absolute',
      top: 130,
    },
    coordText: {
      color: 'rgba(255,255,255,0.4)',
      fontSize: 10,
      fontWeight: '700',
      letterSpacing: 1.2,
      lineHeight: 18,
    },
    ridersText: {
      color: rt.color.neon,
      fontSize: 10,
      fontWeight: '900',
      letterSpacing: 1,
      marginTop: 8,
    },
    copy: {
      bottom: 180,
      gap: 14,
      left: 24,
      position: 'absolute',
      right: 24,
    },
    subcopy: {
      color: 'rgba(255,255,255,0.72)',
      fontSize: 15,
      lineHeight: 23,
      maxWidth: 300,
    },
    ctas: {
      bottom: 50,
      gap: 10,
      left: 20,
      position: 'absolute',
      right: 20,
    },
    loginLink: {
      color: rt.color.white,
      fontSize: 14,
      fontWeight: '800',
      padding: 14,
      textAlign: 'center',
    },
  });
}
