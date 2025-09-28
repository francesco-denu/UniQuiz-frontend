import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { jwtDecode } from 'jwt-decode';
import listApi from '../api/listApi'; // Adjust path as needed

export default function ListScreen({ navigation }) {
  const [lists, setLists] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userId, setUserId] = useState(null);
  const [creating, setCreating] = useState(false);

  const checkLoginStatus = async () => {
    try {
      const token = await AsyncStorage.getItem('jwtToken');
      if (token) {
        const decoded = jwtDecode(token);
        console.log('Decoded JWT:', decoded);

        if (decoded?.user_id) {
          setUserId(decoded.user_id);
        } else if (decoded?.user?.id) {
          setUserId(decoded.user.id);
        } else if (decoded?.id) {
          setUserId(decoded.id);
        } else {
          console.warn('No user id found in token payload');
        }
        setIsLoggedIn(true);
      } else {
        console.log('No token found');
        setIsLoggedIn(false);
        setUserId(null);
      }
    } catch (err) {
      console.error('Error checking login status:', err);
      setIsLoggedIn(false);
      setUserId(null);
    }
  };

  const fetchLists = async () => {
    if (!userId) return;

    setLoading(true);
    try {
      const response = await listApi.getLists(userId);
      if (response.data) {
        setLists(response.data);
      }
    } catch (error) {
      console.error('Error fetching lists:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateList = async () => {
    if (!newListName.trim()) return;
    if (!isLoggedIn || !userId) {
      console.warn('Cannot create list: user not logged in');
      return;
    }

    setCreating(true);
    try {
      const listData = {
        name: newListName.trim(),
        user_id: userId,
      };

      const response = await listApi.createList(listData);

      if (response.data) {
        setLists((prevLists) => [...prevLists, response.data]);
        setNewListName('');
        setModalVisible(false);
      }
    } catch (error) {
      console.error('Error creating list:', error);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteList = async (listId) => {
    try {
      await listApi.deleteList(listId);
      setLists((prevLists) => prevLists.filter((list) => list.id !== listId));
    } catch (error) {
      console.error('Error deleting list:', error);
    }
  };

  const handleListPress = (list) => {
    // Navigate to Quiz screen with list filter
    navigation.navigate('Quiz', {
      filter: 'list',
      listId: list.id,
      // We don't need courseId for list questions since they can be from any course
      courseId: null
    });
  };

  useEffect(() => {
    checkLoginStatus();
  }, []);

  useEffect(() => {
    if (userId) {
      fetchLists();
    }
  }, [userId]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4A90E2" />
        <Text style={styles.loadingText}>Loading lists...</Text>
      </View>
    );
  }

  if (!isLoggedIn) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Please log in to view your lists</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Create List Button */}
      <TouchableOpacity
        style={styles.createButton}
        onPress={() => setModalVisible(true)}
        disabled={creating}
      >
        <Text style={styles.createButtonText}>Create List</Text>
      </TouchableOpacity>

      {/* Lists */}
      {lists.length === 0 ? (
        <Text style={styles.noListsText}>No lists found</Text>
      ) : (
        <ScrollView contentContainerStyle={styles.listContainer}>
          {lists.map((list) => (
            <View key={list.id} style={styles.listRow}>
              <TouchableOpacity
                style={styles.listButton}
                onPress={() => handleListPress(list)}
              >
                <View style={styles.listContent}>
                  <Text style={styles.listButtonText}>{list.name}</Text>
                  <Text style={styles.listSubtext}>Tap to practice questions</Text>
                </View>
              </TouchableOpacity>

              {/* Delete Button */}
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => handleDeleteList(list.id)}
              >
                <Text style={styles.deleteButtonText}>🗑️</Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}

      {/* Modal for creating a new list */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Enter list name:</Text>
            <TextInput
              value={newListName}
              onChangeText={setNewListName}
              placeholder="List name"
              style={styles.input}
              autoFocus
            />
            <TouchableOpacity
              style={[
                styles.createButton,
                creating && styles.createButtonDisabled,
              ]}
              onPress={handleCreateList}
              disabled={creating || !newListName.trim()}
            >
              {creating ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.createButtonText}>Create</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={{ marginTop: 10 }}
              onPress={() => {
                setModalVisible(false);
                setNewListName('');
              }}
              disabled={creating}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  createButton: {
    backgroundColor: '#4A90E2',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 20,
  },
  createButtonDisabled: {
    backgroundColor: '#9BB5D6',
  },
  createButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  listContainer: {
    paddingBottom: 20,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  noListsText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
    color: '#666',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  errorText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#F44336',
  },
  listButton: {
    flex: 1,
    backgroundColor: '#f5f7fb',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  listContent: {
    flex: 1,
  },
  listButtonText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '600',
    marginBottom: 4,
  },
  listSubtext: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
  deleteButton: {
    backgroundColor: '#F44336',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  deleteButtonText: {
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContainer: {
    width: '80%',
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
  },
  modalTitle: {
    marginBottom: 10,
    fontSize: 18,
    fontWeight: 'bold',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 10,
    marginBottom: 20,
    borderRadius: 5,
  },
  cancelText: {
    textAlign: 'center',
    color: '#4A90E2',
    fontSize: 16,
  },
});