import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, TextInput, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/app/constants/colors';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/app/lib/supabase';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

export default function TeamNotesScreen() {
  const { profile, user } = useAuth();
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { 
    fetchNotes(); 
  }, []);

  // ✅ Fetch notes
  const fetchNotes = async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('family_id')
        .eq('id', user.id)
        .single();

      const familyId = profileData?.family_id;
      if (!familyId) {
        setNotes([]);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('team_notes')
        .select('*, profiles:author_id(first_name, last_name)')
        .eq('family_id', familyId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNotes(data || []);
    } catch (error) {
      console.error('Fetch notes error:', error);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Get author name
  const getAuthorName = (note) => {
    if (note.profiles) {
      const firstName = note.profiles.first_name || '';
      const lastName = note.profiles.last_name || '';
      if (firstName || lastName) return `${firstName} ${lastName}`.trim();
    }
    return 'Team Member';
  };

  // ✅ Add note
  const addNote = async () => {
    if (!newNote.trim() || !user?.id) return;

    const { data: profileData } = await supabase
      .from('profiles')
      .select('family_id')
      .eq('id', user.id)
      .single();

    const familyId = profileData?.family_id;
    if (!familyId) {
      Alert.alert('Error', 'You are not associated with any family yet.');
      return;
    }

    try {
      const { error } = await supabase
        .from('team_notes')
        .insert({
          family_id: familyId,
          author_id: user.id,
          content: newNote.trim(),
        });

      if (error) throw error;
      setNewNote('');
      fetchNotes();
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  // ✅ Update note
  const updateNote = async (noteId) => {
    if (!editText.trim()) return;
    try {
      const { error } = await supabase
        .from('team_notes')
        .update({ content: editText.trim(), updated_at: new Date().toISOString() })
        .eq('id', noteId)
        .eq('author_id', user?.id);

      if (error) throw error;
      setEditingId(null);
      setEditText('');
      fetchNotes();
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  // ✅ Delete note
  const deleteNote = (noteId) => {
    Alert.alert(
      'Delete Note',
      'Are you sure you want to delete this note?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('team_notes')
                .delete()
                .eq('id', noteId)
                .eq('author_id', user?.id);

              if (error) throw error;
              fetchNotes();
            } catch (error) {
              Alert.alert('Error', error.message);
            }
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      {/* Simple Header with Gradient Background */}
      <View style={styles.headerGradient}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerTitles}>
            <Text style={styles.headerTitle}>Team Notes</Text>
            <Text style={styles.headerSubtitle}>Shared notes with your team</Text>
          </View>
          <View style={{ width: 40 }} />
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
      >
        <View style={styles.container}>
          {/* Input Section */}
          <View style={styles.inputSection}>
            <TextInput
              style={styles.noteInput}
              placeholder="Write a note for your team..."
              placeholderTextColor={Colors.textLight}
              value={newNote}
              onChangeText={setNewNote}
              multiline
              maxLength={500}
            />
            <TouchableOpacity 
              style={[styles.addBtn, !newNote.trim() && styles.addBtnDisabled]} 
              onPress={addNote} 
              disabled={!newNote.trim()}
            >
              <Ionicons name="send" size={20} color={Colors.white} />
              <Text style={styles.addBtnText}>Post Note</Text>
            </TouchableOpacity>
          </View>

          {/* Notes List */}
          <ScrollView 
            contentContainerStyle={styles.scrollContent} 
            showsVerticalScrollIndicator={false}
          >
            {loading && <ActivityIndicator color={Colors.primary} style={{ marginTop: 20 }} />}

            {notes.length === 0 && !loading ? (
              <View style={styles.emptyState}>
                <Ionicons name="document-text-outline" size={48} color={Colors.textLight} />
                <Text style={styles.emptyText}>No team notes yet</Text>
                <Text style={styles.emptySubtext}>Write the first note above</Text>
              </View>
            ) : (
              notes.map(note => (
                <View key={note.id} style={styles.noteCard}>
                  <View style={styles.noteHeader}>
                    <View style={styles.authorAvatar}>
                      <Text style={styles.authorInitial}>
                        {getAuthorName(note).charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.authorName}>{getAuthorName(note)}</Text>
                      <Text style={styles.noteDate}>
                        {new Date(note.created_at).toLocaleDateString('en-US', {
                          month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                        })}
                      </Text>
                    </View>
                    
                    {/* Only show edit/delete for author */}
                    {note.author_id === user?.id && (
                      <View style={styles.noteActions}>
                        <TouchableOpacity 
                          style={styles.noteActionBtn}
                          onPress={() => { setEditingId(note.id); setEditText(note.content); }}
                        >
                          <Ionicons name="pencil" size={16} color={Colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity 
                          style={styles.noteActionBtn} 
                          onPress={() => deleteNote(note.id)}
                        >
                          <Ionicons name="trash-outline" size={16} color={Colors.danger} />
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>

                  {editingId === note.id ? (
                    <View style={styles.editSection}>
                      <TextInput 
                        style={styles.editInput} 
                        value={editText} 
                        onChangeText={setEditText} 
                        multiline 
                      />
                      <View style={styles.editActions}>
                        <TouchableOpacity 
                          style={styles.cancelEditBtn} 
                          onPress={() => setEditingId(null)}
                        >
                          <Text style={styles.cancelEditText}>Cancel</Text>
                        </TouchableOpacity>
                        <TouchableOpacity 
                          style={styles.saveEditBtn} 
                          onPress={() => updateNote(note.id)}
                        >
                          <Text style={styles.saveEditText}>Save</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    <Text style={styles.noteContent}>{note.content}</Text>
                  )}

                  {note.updated_at !== note.created_at && (
                    <Text style={styles.editedTag}>edited</Text>
                  )}
                </View>
              ))
            )}
            <View style={{ height: 40 }} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerGradient: {
    backgroundColor: Colors.accent,
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitles: {
    flex: 1,
    marginLeft: 14,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 2,
  },
  container: { 
    flex: 1, 
    backgroundColor: Colors.background 
  },
  inputSection: {
    padding: 16, 
    backgroundColor: Colors.white,
    borderBottomWidth: 1, 
    borderBottomColor: Colors.border,
  },
  noteInput: {
    backgroundColor: Colors.inputBg, 
    borderRadius: 14, 
    borderWidth: 1,
    borderColor: Colors.border, 
    paddingHorizontal: 16, 
    paddingTop: 14, 
    paddingBottom: 14,
    fontSize: 15, 
    color: Colors.text, 
    minHeight: 80, 
    textAlignVertical: 'top',
  },
  addBtn: {
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center',
    backgroundColor:'#27056c', 
    borderRadius: 14, 
    height: 44, 
    marginTop: 10, 
    gap: 8,
  },
  addBtnDisabled: { 
    opacity: 0.5 
  },
  addBtnText: { 
    color: Colors.white, 
    fontSize: 15, 
    fontWeight: '700' 
  },
  scrollContent: { 
    padding: 16, 
    paddingBottom: 40 
  },
  emptyState: { 
    alignItems: 'center', 
    paddingVertical: 60 
  },
  emptyText: { 
    fontSize: 18, 
    fontWeight: '600', 
    color: Colors.textDark, 
    marginTop: 12 
  },
  emptySubtext: { 
    fontSize: 14, 
    color: Colors.textLight, 
    marginTop: 4 
  },
  noteCard: {
    backgroundColor: Colors.white, 
    borderRadius: 16, 
    padding: 16, 
    marginBottom: 12,
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, 
    shadowRadius: 8, 
    elevation: 2,
  },
  noteHeader: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: 12 
  },
  authorAvatar: {
    width: 36, 
    height: 36, 
    borderRadius: 18, 
    backgroundColor: Colors.accent,
    justifyContent: 'center', 
    alignItems: 'center', 
    marginRight: 10,
  },
  authorInitial: { 
    fontSize: 16, 
    fontWeight: '700', 
    color: Colors.white 
  },
  authorName: { 
    fontSize: 14, 
    fontWeight: '600', 
    color: Colors.textDark 
  },
  noteDate: { 
    fontSize: 12, 
    color: Colors.textLight, 
    marginTop: 1 
  },
  noteActions: { 
    flexDirection: 'row', 
    gap: 4 
  },
  noteActionBtn: {
    width: 32, 
    height: 32, 
    borderRadius: 16, 
    backgroundColor: Colors.inputBg,
    justifyContent: 'center', 
    alignItems: 'center',
  },
  noteContent: { 
    fontSize: 15, 
    color: Colors.text, 
    lineHeight: 22 
  },
  editedTag: { 
    fontSize: 11, 
    color: Colors.textLight, 
    fontStyle: 'italic', 
    marginTop: 8, 
    textAlign: 'right' 
  },
  editSection: { 
    marginTop: 4 
  },
  editInput: {
    backgroundColor: Colors.inputBg, 
    borderRadius: 12, 
    borderWidth: 1,
    borderColor: Colors.primary, 
    paddingHorizontal: 14, 
    paddingVertical: 10,
    fontSize: 15, 
    color: Colors.text, 
    minHeight: 60, 
    textAlignVertical: 'top',
  },
  editActions: { 
    flexDirection: 'row', 
    justifyContent: 'flex-end', 
    gap: 8, 
    marginTop: 8 
  },
  cancelEditBtn: { 
    paddingHorizontal: 16, 
    paddingVertical: 8, 
    borderRadius: 10 
  },
  cancelEditText: { 
    fontSize: 14, 
    fontWeight: '600', 
    color: Colors.textLight 
  },
  saveEditBtn: {
    paddingHorizontal: 16, 
    paddingVertical: 8, 
    borderRadius: 10, 
    backgroundColor: Colors.primary,
  },
  saveEditText: { 
    fontSize: 14, 
    fontWeight: '600', 
    color: Colors.white 
  },
});