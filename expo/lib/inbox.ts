// Which notices from the shop this phone has already shown: everything up to the last time the inbox was opened.
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "dc.inbox.seen";

export const inboxSeenAt = async (): Promise<string> => (await AsyncStorage.getItem(KEY)) ?? "";

export const markInboxSeen = (newest: string) => AsyncStorage.setItem(KEY, newest);

/** Notices that arrived after the inbox was last opened. */
export const unreadNotices = (items: readonly { createdAt: string }[], seenAt: string) =>
  seenAt ? items.filter((n) => new Date(n.createdAt).getTime() > new Date(seenAt).getTime()).length : items.length;
