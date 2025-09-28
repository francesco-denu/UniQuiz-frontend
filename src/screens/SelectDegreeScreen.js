// SelectDegreeScreen.js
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
import { useNavigation } from '@react-navigation/native';
import degreeApi from '../api/degreeApi';

export default function SelectDegreeScreen() {
  const [degrees, setDegrees] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigation = useNavigation();

  useEffect(() => {
    const fetchDegrees = async () => {
      try {
        const response = await degreeApi.getDegrees();
        setDegrees(response.data);
      } catch (error) {
        console.error(error);
        Alert.alert('Error', 'Failed to load degrees. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    fetchDegrees();
  }, []);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4A90E2" />
      </View>
    );
  }

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.degreeItem}
      onPress={() => navigation.navigate('SelectCourse', { degreeId: item.id })}
    >
      <Text style={styles.degreeText}>{item.name}</Text>
      <Text style={styles.degreeDescription}>
        {item.description ? item.description : 'No description available'}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={degrees}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No degrees found</Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  degreeItem: { paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: '#ddd' },
  degreeText: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  degreeDescription: { fontSize: 14, color: '#666', marginTop: 5 },
  emptyText: { textAlign: 'center', marginTop: 20, color: '#888' },
});
