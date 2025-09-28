import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  Alert,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRoute, useNavigation } from '@react-navigation/native';
import courseApi from '../api/courseApi';

export default function SelectCourseScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const degreeId = route.params?.degreeId;
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // Fetch courses
  useEffect(() => {
    const fetchCourses = async () => {
      setLoading(true);
      try {
        const response = await courseApi.getCoursesByDegreeId(degreeId);
        setCourses(Array.isArray(response?.data) ? response.data : []);
      } catch (error) {
        console.error('Error fetching courses:', error);
        Alert.alert('Error', 'Failed to load courses. Please try again.');
        setCourses([]);
      } finally {
        setLoading(false);
      }
    };

    if (degreeId !== undefined) {
      fetchCourses();
    } else {
      setLoading(false);
      setCourses([]);
      console.warn('SelectCourseScreen: degreeId is undefined');
    }
  }, [degreeId]);

  // Check login status
  const checkLoginStatus = async () => {
    try {
      const token = await AsyncStorage.getItem('jwtToken');
      setIsLoggedIn(!!token);
    } catch (err) {
      console.error('Error checking login status:', err);
      setIsLoggedIn(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      checkLoginStatus();
    });
    return unsubscribe;
  }, [navigation]);

  const handleLogout = async () => {
    try {
      await AsyncStorage.removeItem('jwtToken');
      setIsLoggedIn(false);
      Alert.alert('Logged out', 'You have been logged out successfully.');
    } catch (err) {
      console.error('Logout error:', err);
      Alert.alert('Error', 'Failed to logout.');
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4A90E2" />
      </View>
    );
  }

  const renderItem = ({ item, index }) => (
    <View style={styles.courseRow}>
      <TouchableOpacity
        style={styles.courseName}
        onPress={() => navigation.navigate('Quiz', { courseId: item.id })}
        activeOpacity={0.7}
      >
        <Text numberOfLines={1} style={styles.courseText}>
          {item.name ?? 'Untitled course'}
        </Text>
      </TouchableOpacity>

      {/* Show action buttons only if logged in */}
      {isLoggedIn && (
        <View style={styles.buttonsContainer}>
          <TouchableOpacity
            style={[styles.actionButton, styles.mistaken]}
            onPress={() =>
              navigation.navigate('Quiz', { courseId: item.id, filter: 'mistaken' })
            }
            accessibilityLabel="Show mistaken questions"
            activeOpacity={0.8}
          >
            <Text style={styles.actionText}>❌</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.unseen]}
            onPress={() =>
              navigation.navigate('Quiz', { courseId: item.id, filter: 'unseen' })
            }
            accessibilityLabel="Show unseen questions"
            activeOpacity={0.8}
          >
            <Text style={styles.actionText}>🆕</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={courses}
        keyExtractor={(item, idx) => (item?.id != null ? String(item.id) : String(idx))}
        renderItem={renderItem}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No courses found</Text>
        }
        contentContainerStyle={courses.length === 0 ? { flex: 1, justifyContent: 'center' } : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  courseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f7fb',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#eee',
  },

  courseName: {
    flex: 1,
    marginRight: 8,
    justifyContent: 'center',
  },

  courseText: {
    fontSize: 16,
    color: '#222',
  },

  buttonsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  actionButton: {
    minWidth: 42,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
    paddingHorizontal: 8,
  },

  mistaken: {
    backgroundColor: '#E74C3C',
  },

  unseen: {
    backgroundColor: '#F39C12',
  },

  actionText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },

  emptyText: { textAlign: 'center', marginTop: 20, color: '#888' },
});
