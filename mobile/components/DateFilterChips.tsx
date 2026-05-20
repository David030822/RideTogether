import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { Chip, rt } from '@/components/ridetogether-ui';
import { RtColors, useTheme } from '@/src/context/ThemeContext';
import {
  addDays,
  DATE_FILTER_OPTIONS,
  defaultCustomDate,
  parseLocalDate,
  startOfDay,
  toLocalDateString,
} from '@/src/utils/dateFilters';
import type { DateFilterKey, DateFilterValue } from '@/src/utils/dateFilters';

export function DateFilterChips({
  value,
  customDate,
  onChange,
  style,
  contentContainerStyle,
  inactiveTextStyle,
  activeStyle,
  activeTextStyle,
}: {
  value: DateFilterValue;
  customDate?: string;
  onChange: (value: DateFilterValue, customDate?: string) => void;
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  inactiveTextStyle?: StyleProp<TextStyle>;
  activeStyle?: StyleProp<ViewStyle>;
  activeTextStyle?: StyleProp<TextStyle>;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerValue = parseLocalDate(customDate) ?? parseLocalDate(defaultCustomDate())!;
  const minimumDate = startOfDay(addDays(new Date(), 1));

  function selectFilter(key: DateFilterKey) {
    if (value === key) {
      setPickerOpen(false);
      onChange(null);
      return;
    }

    if (key === 'custom') {
      const nextDate = customDate ?? defaultCustomDate();
      onChange('custom', nextDate);
      setPickerOpen(true);
      return;
    }
    setPickerOpen(false);
    onChange(key);
  }

  function onPickerChange(event: DateTimePickerEvent, selected?: Date) {
    if (Platform.OS === 'android') setPickerOpen(false);
    if (event.type === 'dismissed') return;
    const picked = selected ?? pickerValue;
    const clamped = picked < minimumDate ? minimumDate : picked;
    onChange('custom', toLocalDateString(clamped));
  }

  return (
    <View style={style}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.row, contentContainerStyle]}
      >
        {DATE_FILTER_OPTIONS.map((option) => {
          const active = value === option.key;
          return (
            <Pressable key={option.key} onPress={() => selectFilter(option.key)}>
              <Chip
                tone={active ? 'ink' : 'line'}
                style={active ? activeStyle : undefined}
                textStyle={active ? activeTextStyle : inactiveTextStyle}
              >
                {option.label}
              </Chip>
            </Pressable>
          );
        })}
      </ScrollView>

      {pickerOpen && (
        <View style={styles.pickerRow}>
          <DateTimePicker
            value={pickerValue}
            mode="date"
            display={Platform.OS === 'ios' ? 'compact' : 'default'}
            minimumDate={minimumDate}
            onChange={onPickerChange}
            themeVariant="light"
          />
          {Platform.OS === 'ios' ? (
            <Pressable onPress={() => setPickerOpen(false)} style={styles.doneButton}>
              <Text style={styles.doneText}>DONE</Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </View>
  );
}

function makeStyles(colors: RtColors) {
  return StyleSheet.create({
    row: { gap: 8 },
    pickerRow: {
      alignItems: 'center',
      alignSelf: 'flex-start',
      backgroundColor: colors.surface,
      borderColor: colors.line,
      borderRadius: 12,
      borderWidth: 1,
      flexDirection: 'row',
      gap: 8,
      marginTop: 8,
      paddingHorizontal: 8,
      paddingVertical: 6,
    },
    doneButton: {
      backgroundColor: rt.color.orange,
      borderRadius: 999,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    doneText: { color: rt.color.white, fontSize: 11, fontWeight: '900' },
  });
}
