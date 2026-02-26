import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Message } from '../types';
import { formatTime } from '../utils/time';

interface ChatBubbleProps {
  message: Message;
  isMe: boolean;
}

export const ChatBubble: React.FC<ChatBubbleProps> = ({ message, isMe }) => {
  return (
    <View style={[styles.row, isMe ? styles.rowRight : styles.rowLeft]}>
      <View style={[styles.bubble, isMe ? styles.bubbleMe : styles.bubbleThem]}>
        <Text style={[styles.text, isMe ? styles.textMe : styles.textThem]}>
          {message.text}
        </Text>
        <Text style={styles.time}>{formatTime(message.timestamp)}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', paddingHorizontal: 16, marginVertical: 3 },
  rowRight: { justifyContent: 'flex-end' },
  rowLeft: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '75%',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 10,
    paddingBottom: 6,
  },
  bubbleMe: {
    backgroundColor: '#6366f1',
    borderBottomRightRadius: 4,
  },
  bubbleThem: {
    backgroundColor: '#242424',
    borderBottomLeftRadius: 4,
  },
  text: { fontSize: 16, lineHeight: 20 },
  textMe: { color: '#fff' },
  textThem: { color: '#e5e5e5' },
  time: { color: 'rgba(255,255,255,0.5)', fontSize: 10, marginTop: 3, textAlign: 'right' },
});
