// Review authors this person chose not to see, kept on this phone.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

const KEY = "dc.hiddenAuthors";
let hidden: string[] = [];
let read = false;
const listeners = new Set<() => void>();
const publish = (next: string[]) => {
  hidden = next;
  listeners.forEach((listener) => listener());
  void AsyncStorage.setItem(KEY, JSON.stringify(next));
};

export const hideAuthor = (username: string) => publish([...new Set([...hidden, username])]);
export const showAuthor = (username: string) => publish(hidden.filter((u) => u !== username));

export function useHiddenAuthors(): string[] {
  const [value, setValue] = useState(hidden);
  useEffect(() => {
    const listener = () => setValue(hidden);
    listeners.add(listener);
    if (!read) {
      read = true;
      void AsyncStorage.getItem(KEY).then((stored) => {
        try {
          const list: unknown = stored ? JSON.parse(stored) : [];
          hidden = Array.isArray(list) ? list.map(String) : [];
        } catch {
          hidden = [];
        }
        listeners.forEach((l) => l());
      });
    }
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return value;
}
