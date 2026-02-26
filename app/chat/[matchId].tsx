import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { subscribeToMessages, sendMessage, markMessagesRead } from '../../services/chat';
import { getMatch, getOtherUid } from '../../services/matches';
import { getUserProfile } from '../../services/auth';
import { blockUser, reportUser } from '../../services/auth';
import { ChatBubble } from '../../components/ChatBubble';
import { useAppStore } from '../../store';
import { Message, MatchDoc, UserProfile } from '../../types';

export default function ChatScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAppStore();

  const [messages, setMessages] = useState<Message[]>([]);
  const [match, setMatch] = useState<MatchDoc | null>(null);
  const [otherProfile, setOtherProfile] = useState<UserProfile | null>(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);

  const flatListRef = useRef<FlatList>(null);

  // Load match + other profile
  useEffect(() => {
    if (!matchId || !user) return;
    (async () => {
      const m = await getMatch(matchId);
      if (!m) { router.back(); return; }
      setMatch(m);
      const otherUid = getOtherUid(m, user.uid);
      const p = await getUserProfile(otherUid);
      setOtherProfile(p);
      setLoading(false);
    })();
  }, [matchId, user?.uid]);

  // Subscribe to messages
  useEffect(() => {
    if (!matchId) return;
    const unsub = subscribeToMessages(matchId, (msgs) => {
      setMessages(msgs);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    });
    return unsub;
  }, [matchId]);

  // Mark read on mount
  useEffect(() => {
    if (matchId && user) {
      markMessagesRead(matchId, user.uid).catch(console.warn);
    }
  }, [matchId, user?.uid]);

  async function handleSend() {
    if (!text.trim() || !matchId || !user) return;
    setSending(true);
    const content = text.trim();
    setText('');
    try {
      await sendMessage(matchId, user.uid, content);
    } catch {
      Alert.alert('Error', 'Could not send message. Please try again.');
      setText(content);
    } finally {
      setSending(false);
    }
  }

  function handleOptions() {
    if (!otherProfile || !user) return;
    Alert.alert(otherProfile.displayName, undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Block',
        style: 'destructive',
        onPress: async () => {
          await blockUser(user.uid, otherProfile.uid);
          router.back();
        },
      },
      {
        text: 'Report',
        style: 'destructive',
        onPress: () => {
          Alert.prompt(
            'Report reason',
            'Please briefly describe the issue',
            async (details) => {
              await reportUser(user.uid, otherProfile.uid, 'other', details ?? '');
              Alert.alert('Reported', 'Thank you. We\'ll review this.');
            },
          );
        },
      },
    ]);
  }

  if (loading || !otherProfile) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color="#6366f1" />
      </View>
    );
  }

  const photo = otherProfile.photos?.[0];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#0a0a0a' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#ccc" />
        </Pressable>
        <View style={styles.headerInfo}>
          {photo ? (
            <Image source={{ uri: photo }} style={styles.headerAvatar} contentFit="cover" />
          ) : (
            <View style={[styles.headerAvatar, styles.avatarPlaceholder]}>
              <Text style={styles.avatarInitial}>
                {otherProfile.displayName?.[0]?.toUpperCase() ?? '?'}
              </Text>
            </View>
          )}
          <View>
            <Text style={styles.headerName}>{otherProfile.displayName}</Text>
            <Text style={styles.headerSub}>Matched nearby</Text>
          </View>
        </View>
        <Pressable style={styles.optionsBtn} onPress={handleOptions}>
          <Ionicons name="ellipsis-horizontal" size={22} color="#555" />
        </Pressable>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.msgId}
        renderItem={({ item }) => (
          <ChatBubble message={item} isMe={item.fromUid === user?.uid} />
        )}
        contentContainerStyle={styles.messagesList}
        onContentSizeChange={() =>
          flatListRef.current?.scrollToEnd({ animated: false })
        }
        ListEmptyComponent={
          <View style={styles.emptyMessages}>
            <Text style={styles.emptyMessagesText}>
              Say hi to {otherProfile.displayName}! 👋
            </Text>
          </View>
        }
      />

      {/* Input */}
      <View style={[styles.inputRow, { paddingBottom: insets.bottom + 8 }]}>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          placeholder={`Message ${otherProfile.displayName}…`}
          placeholderTextColor="#444"
          multiline
          maxLength={1000}
          returnKeyType="default"
        />
        <Pressable
          style={[styles.sendBtn, (!text.trim() || sending) && styles.sendBtnDisabled]}
          onPress={handleSend}
          disabled={!text.trim() || sending}
        >
          {sending ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="send" size={18} color="#fff" />
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, backgroundColor: '#0a0a0a', alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: '#0f0f0f',
    borderBottomWidth: 1,
    borderBottomColor: '#1e1e1e',
    gap: 12,
  },
  backBtn: { padding: 4 },
  headerInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerAvatar: { width: 38, height: 38, borderRadius: 19 },
  avatarPlaceholder: {
    backgroundColor: '#2e2e2e',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: { color: '#fff', fontSize: 14, fontWeight: '600' },
  headerName: { color: '#fff', fontSize: 16, fontWeight: '700' },
  headerSub: { color: '#555', fontSize: 12 },
  optionsBtn: { padding: 4 },
  messagesList: { paddingVertical: 12 },
  emptyMessages: { alignItems: 'center', paddingVertical: 40 },
  emptyMessagesText: { color: '#444', fontSize: 14 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingTop: 8,
    backgroundColor: '#0f0f0f',
    borderTopWidth: 1,
    borderTopColor: '#1e1e1e',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: '#fff',
    fontSize: 16,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: '#2e2e2e',
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#6366f1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: { backgroundColor: '#2e2e2e' },
});
