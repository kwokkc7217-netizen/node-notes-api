// mobile/App.js — Expo React Native client for node-notes-api
// Covers Hutchison skills: React Native, REST API integration
// Backend: https://node-notes-api-2he1.onrender.com (Express + Postgres)

import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";

const API_BASE = "https://notes.hkdailyplaces.win";

export default function App() {
  const [notes, setNotes] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true); // First load
  const [refreshing, setRefreshing] = useState(false); // Pull to refresh
  const [hello, setHello] = useState(""); // /api/hello status
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null); // ID of the note waiting for confirm (used by the Modal; Alert is a no-op on web)

  // ---- API calls ----
  async function loadNotes() {
    const res = await fetch(`${API_BASE}/api/notes`);
    if (!res.ok) throw new Error(`GET /api/notes -> ${res.status}`);
    return res.json(); // [{ id, text, created_at }]
  }

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError("");
    try {
      const [helloRes, noteList] = await Promise.all([
        fetch(`${API_BASE}/api/hello`).then((r) => r.json()),
        loadNotes(),
      ]);
      setHello(helloRes.message);
      setNotes(noteList);
    } catch (e) {
      setError(e.message);
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function addNote() {
    const t = text.trim();
    if (!t) return;
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: t }),
      });
      if (!res.ok) throw new Error(`POST /api/notes -> ${res.status}`);
      const created = await res.json();
      setNotes((prev) => [created, ...prev]); // Newest first (matches the API's DESC order)
      setText("");
    } catch (e) {
      setError(e.message);
    }
  }

  function confirmDelete(id) {
    setDeletingId(id); // Open the Modal confirm (not Alert.alert: react-native-web's version is a no-op, so tapping it on web does nothing)
  }

  async function deleteNote(id) {
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/notes/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(`DELETE /api/notes/${id} -> ${res.status}`);
      setNotes((prev) => prev.filter((n) => n.id !== id));
    } catch (e) {
      setError(e.message);
    } finally {
      setDeletingId(null);
    }
  }

  // ---- UI ----
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={styles.hint}>載入緊…（Render 免費版 cold start，第一次可能要等一陣）</Text>
        <StatusBar style="auto" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Notes</Text>
      {!!hello && <Text style={styles.hint}>{hello}</Text>}
      {!!error && <Text style={styles.error}>⚠ {error}</Text>}

      <View style={styles.row}>
        <TextInput
          style={styles.input}
          placeholder="新增一條 note…"
          value={text}
          onChangeText={setText}
          onSubmitEditing={addNote}
          returnKeyType="done"
        />
        <TouchableOpacity style={styles.addBtn} onPress={addNote}>
          <Text style={styles.addBtnText}>＋</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={notes}
        keyExtractor={(item) => String(item.id)}
        refreshing={refreshing}
        onRefresh={refresh}
        ListEmptyComponent={<Text style={styles.hint}>暫時冇 notes，上面加一條啦。</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.noteText}>{item.text}</Text>
            <TouchableOpacity onPress={() => confirmDelete(item.id)}>
              <Text style={styles.del}>刪除</Text>
            </TouchableOpacity>
          </View>
        )}
      />
      <StatusBar style="auto" />

      <Modal visible={deletingId !== null} transparent animationType="fade">
        <View style={styles.modalBg}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>刪除</Text>
            <Text style={styles.modalMsg}>確定刪除呢條 note？</Text>
            <View style={styles.modalRow}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalCancel]}
                onPress={() => setDeletingId(null)}
              >
                <Text>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalOk]}
                onPress={() => deleteNote(deletingId)}
              >
                <Text style={styles.modalOkText}>刪除</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60, paddingHorizontal: 16, backgroundColor: "#fff" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  title: { fontSize: 28, fontWeight: "bold", marginBottom: 4 },
  hint: { color: "#888", fontSize: 13, marginBottom: 8 },
  error: { color: "#c00", marginBottom: 8 },
  row: { flexDirection: "row", marginBottom: 12 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  addBtn: {
    marginLeft: 8,
    backgroundColor: "#14532d",
    borderRadius: 8,
    width: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnText: { color: "#fff", fontSize: 24, lineHeight: 28 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    backgroundColor: "#fafafa",
  },
  noteText: { flex: 1, fontSize: 16, marginRight: 8 },
  del: { color: "#c00", fontSize: 14 },
  modalBg: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  modalBox: { backgroundColor: "#fff", borderRadius: 12, padding: 20, width: 280 },
  modalTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 8 },
  modalMsg: { fontSize: 15, marginBottom: 16 },
  modalRow: { flexDirection: "row", justifyContent: "flex-end" },
  modalBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, marginLeft: 8 },
  modalCancel: { backgroundColor: "#eee" },
  modalOk: { backgroundColor: "#c00" },
  modalOkText: { color: "#fff" },
});
