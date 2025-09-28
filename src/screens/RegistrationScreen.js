import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView } from 'react-native';
import authApi from '../api/authApi'; // make sure this path is correct

export default function RegistrationScreen({ navigation }) {
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!name || !surname || !username || !email || !password) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    const payload = { name, surname, username, email, password };
    console.log('Register payload:', payload);

    setLoading(true);
    try {
      const response = await authApi.registerUser(payload);

      console.log('Register response:', response);

      // Check if response status indicates success
      if (response && (response.status === 200 || response.status === 201)) {
        Alert.alert('Success', 'Registration successful!');
        navigation.navigate('Login'); // Move to LoginScreen
        // Clear inputs
        setName('');
        setSurname('');
        setUsername('');
        setEmail('');
        setPassword('');
      } else {
        // Response exists but status not 200/201
        console.warn('Unexpected response:', response);
        Alert.alert('Error', 'Registration failed. Check console for details.');
      }
    } catch (error) {
      console.error('Registration error:', error);

      // Display server error message if available
      const message =
        error.response?.data?.message ||
        error.message ||
        'Failed to register. Check console for details.';
      Alert.alert('Error', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Register</Text>

      <TextInput style={styles.input} placeholder="Name" value={name} onChangeText={setName} />
      <TextInput style={styles.input} placeholder="Surname" value={surname} onChangeText={setSurname} />
      <TextInput style={styles.input} placeholder="Username" value={username} onChangeText={setUsername} />
      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? 'Registering...' : 'Register'}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => navigation.navigate('Login')}>
        <Text style={styles.loginLink}>Already have an account? Login</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#F5F5F5' },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 30 },
  input: { width: '100%', padding: 15, borderWidth: 1, borderColor: '#CCC', borderRadius: 10, marginBottom: 15, backgroundColor: '#FFF' },
  button: { width: '100%', padding: 15, backgroundColor: '#4A90E2', borderRadius: 10, marginTop: 10, alignItems: 'center' },
  buttonText: { color: '#FFF', fontSize: 18, fontWeight: 'bold' },
  loginLink: { marginTop: 20, color: '#4A90E2', textDecorationLine: 'underline' },
});
