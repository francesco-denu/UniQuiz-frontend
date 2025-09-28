import React from 'react';
import { TouchableOpacity, Text } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import MainMenuScreen from '../screens/MainMenuScreen';
import RegistrationScreen from '../screens/RegistrationScreen';
import LoginScreen from '../screens/LoginScreen';
import SelectDegreeScreen from '../screens/SelectDegreeScreen';
import CourseScreen from '../screens/CourseScreen';
import SelectCourseScreen from '../screens/SelectCourseScreen';
import ProfileScreen from '../screens/ProfileScreen';
import QuizScreen from '../screens/QuizScreen';
import ListScreen from '../screens/ListScreen';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  // Custom Main Menu button
  const mainMenuButton = (navigation) => (
    <TouchableOpacity
      onPress={() => navigation.navigate('MainMenu')}
      style={{ paddingHorizontal: 10 }}
    >
      <Text style={{ color: '#4A90E2', fontWeight: 'bold' }}>Main Menu</Text>
    </TouchableOpacity>
  );

  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="MainMenu">
        <Stack.Screen
          name="MainMenu"
          component={MainMenuScreen}
          options={{ headerShown: false }} // No header for main menu
        />

        <Stack.Screen
          name="Registration"
          component={RegistrationScreen}
          options={({ navigation }) => ({
            headerLeft: () => mainMenuButton(navigation),
            headerBackVisible: false,
            headerTitle: '', 
          })}
        />

        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={({ navigation }) => ({
            headerLeft: () => mainMenuButton(navigation),
            headerBackVisible: false,
            headerTitle: '', 
          })}
        />

        <Stack.Screen
          name="SelectDegree"
          component={SelectDegreeScreen}
          options={({ navigation }) => ({
            headerLeft: () => mainMenuButton(navigation),
            headerBackVisible: false,
            headerTitle: '', 
          })}
        />

        <Stack.Screen
          name="Course"
          component={CourseScreen}
          options={({ navigation }) => ({
            headerLeft: () => mainMenuButton(navigation),
            headerBackVisible: false,
            headerTitle: '',
          })}
        />

        <Stack.Screen
          name="SelectCourse"
          component={SelectCourseScreen}
          options={({ navigation }) => ({
            headerLeft: () => mainMenuButton(navigation),
            headerBackVisible: false,
            headerTitle: '',
          })}
        />

        <Stack.Screen
          name="Profile"
          component={ProfileScreen}
          options={({ navigation }) => ({
            headerLeft: () => mainMenuButton(navigation),
            headerBackVisible: false,
            headerTitle: '',
          })}
        />

        <Stack.Screen
          name="List"
          component={ListScreen}
          options={({ navigation }) => ({
            headerLeft: () => mainMenuButton(navigation),
            headerBackVisible: false,
            headerTitle: '',
          })}
        />

        <Stack.Screen
          name="Quiz"
          component={QuizScreen}
          options={({ navigation }) => ({
            headerLeft: () => mainMenuButton(navigation),
            headerBackVisible: false,
            headerTitle: '', 
          })}
        />

      </Stack.Navigator>
    </NavigationContainer>
  );
}
