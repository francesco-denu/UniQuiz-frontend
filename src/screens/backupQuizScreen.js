import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { useRoute } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { jwtDecode } from 'jwt-decode';
import Slider from '@react-native-community/slider'; // <-- Slider import
import questionApi from '../api/questionApi'; 
import answerApi from '../api/answerApi';
import feedbackApi from '../api/feedbackApi';

export default function QuizScreen() {
  const route = useRoute();
  const { courseId } = route.params;

  const [question, setQuestion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedOption, setSelectedOption] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userId, setUserId] = useState(null);

  // Slider state
  const [sliderValue, setSliderValue] = useState(3);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const options = ['a', 'b', 'c', 'd'];

  /**
   * Decode the token and set the user ID
   */
  const checkLoginStatus = async () => {
    try {
      const token = await AsyncStorage.getItem('jwtToken');

      if (token) {
        const decoded = jwtDecode(token);
        console.log('Decoded JWT:', decoded);

        // Adjust depending on how your token payload looks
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

  /**
   * Fetch a random question
   */
  const fetchRandomQuestion = async () => {
    setLoading(true);
    setSelectedOption(null);
    setShowFeedback(false);
    setIsCorrect(null);

    try {
      const response = await questionApi.getRandomQuestion(courseId);
      if (response.data) {
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 100,
          useNativeDriver: true,
        }).start(() => {
          setQuestion(response.data);
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }).start();
        });
      }
    } catch (error) {
      console.error('Error fetching question:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Send user's answer to the backend using answerApi
   */
  const submitAnswer = async (selectedAnswer) => {
    console.log('isLoggedIn:', isLoggedIn);
    console.log('userId:', userId);
    console.log('question:', question);

    if (!isLoggedIn || !userId || !question) {
      console.warn('Cannot submit answer because data is missing.');
      return;
    }

    const data = {
      question_id: question.id,
      user_id: userId,
      answer: selectedAnswer,
    };

    try {
      console.log('Submitting answer via answerApi:', data);
      const response = await answerApi.userAnswers(data);
      console.log('Answer submitted successfully:', response.data);
    } catch (error) {
      console.error(
        'Error submitting answer:',
        error.response?.data || error.message
      );
    }
  };

  /**
   * When user selects an option
   */
  const handleOptionPress = (opt) => {
    console.log('Option selected:', opt);

    setSelectedOption(opt);
    setShowFeedback(true);

    const correct = opt.toLowerCase() === question.answer.toLowerCase();
    setIsCorrect(correct);

    // Submit answer immediately
    submitAnswer(opt);

    // Fetch next question after 1.5 seconds
    setTimeout(fetchRandomQuestion, 1500);
  };

  /**
   * Save slider feedback to backend
   */
  const handleSliderComplete = async (value) => {
    console.log('Slider value selected:', value);

    if (!isLoggedIn || !userId || !question) {
      console.warn('Cannot submit slider feedback because data is missing.');
      return;
    }

    const data = {
      question_id: question.id,
      user_id: userId,
      feedback: value.toString(), // Send as string
    };

    try {
      console.log('Submitting slider feedback:', data);
      const response = await feedbackApi.addFeedback(data);
      console.log('Feedback submitted successfully:', response.data);
    } catch (error) {
      console.error(
        'Error submitting feedback:',
        error.response?.data || error.message
      );
    }
  };

  /**
   * On component mount
   */
  useEffect(() => {
    checkLoginStatus();
    fetchRandomQuestion();
  }, [courseId]);

  /**
   * Show loading spinner
   */
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4A90E2" />
      </View>
    );
  }

  /**
   * Show message if no questions
   */
  if (!question) {
    return (
      <View style={styles.center}>
        <Text>No question available.</Text>
      </View>
    );
  }

  /**
   * Button styling for correct/incorrect answers
   */
  const getButtonStyle = (opt) => {
    if (!showFeedback) return styles.optionButton;

    if (opt.toLowerCase() === question.answer.toLowerCase()) {
      return { ...styles.optionButton, backgroundColor: '#4CAF50', borderColor: '#4CAF50' };
    }

    if (opt === selectedOption && !isCorrect) {
      return { ...styles.optionButton, backgroundColor: '#F44336', borderColor: '#F44336' };
    }

    return styles.optionButton;
  };

  const getTextStyle = (opt) => {
    if (!showFeedback) return styles.optionText;
    return { ...styles.optionText, color: '#fff', fontWeight: 'bold' };
  };

  /**
   * Main UI
   */
  return (
    <Animated.View style={{ ...styles.container, opacity: fadeAnim }}>
      <Text style={styles.questionText}>{question.text}</Text>

      {options.map((opt) => (
        <TouchableOpacity
          key={opt}
          style={getButtonStyle(opt)}
          disabled={showFeedback}
          onPress={() => handleOptionPress(opt)}
        >
          <Text style={getTextStyle(opt)}>
            {opt.toUpperCase()}. {question[opt]}
          </Text>
        </TouchableOpacity>
      ))}

    {isLoggedIn && (
      <View style={styles.sliderContainer}>
        <Text style={styles.sliderLabel}>How hard was this question?</Text>
        <Slider
          style={{ width: '100%', height: 30 }}
          minimumValue={1}
          maximumValue={3}
          step={1}
          value={sliderValue}
          minimumTrackTintColor={
            sliderValue === 1 ? '#4CAF50' : sliderValue === 2 ? '#FFEB3B' : '#F44336'
          }
          maximumTrackTintColor="#ddd"
          thumbTintColor={
            sliderValue === 1 ? '#4CAF50' : sliderValue === 2 ? '#FFEB3B' : '#F44336'
          }
          onValueChange={(value) => setSliderValue(value)}
          onSlidingComplete={handleSliderComplete}
        />
        <View style={styles.sliderColorHint}>
          <View style={[styles.colorBox, { backgroundColor: '#4CAF50' }]} />
          <View style={[styles.colorBox, { backgroundColor: '#FFEB3B' }]} />
          <View style={[styles.colorBox, { backgroundColor: '#F44336' }]} />
        </View>
        <View style={styles.sliderLabels}>
          <Text style={styles.labelText}>Easy</Text>
          <Text style={styles.labelText}>Medium</Text>
          <Text style={styles.labelText}>Hard</Text>
        </View>
      </View>
    )}


    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  questionText: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
  },
  optionButton: {
    paddingVertical: 15,
    paddingHorizontal: 10,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  optionText: { fontSize: 18, color: '#333' },
sliderContainer: {
  marginTop: 30,
  alignItems: 'stretch',
  paddingHorizontal: 20,
},
sliderLabel: {
  textAlign: 'center',
  fontSize: 16,
  marginBottom: 10,
  color: '#333',
  fontWeight: '500',
},
sliderColorHint: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  marginTop: 5,
  marginHorizontal: 20,
},
colorBox: {
  width: 20,
  height: 5,
  borderRadius: 2,
},
sliderLabels: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  marginTop: 5,
  marginHorizontal: 10,
},
labelText: {
  fontSize: 12,
  color: '#666',
  fontWeight: '500',
},

});



---------



import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { useRoute } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { jwtDecode } from 'jwt-decode';
import Slider from '@react-native-community/slider'; // <-- Slider import
import questionApi from '../api/questionApi'; 
import answerApi from '../api/answerApi';
import feedbackApi from '../api/feedbackApi';

export default function QuizScreen() {
  const route = useRoute();
  const { courseId } = route.params;

  const [question, setQuestion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedOption, setSelectedOption] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userId, setUserId] = useState(null);

  // Slider state - default Medium
  const [sliderValue, setSliderValue] = useState(2);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const options = ['a', 'b', 'c', 'd'];

  /**
   * Decode the token and set the user ID
   */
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

  /**
   * Fetch a random question
   */
  const fetchRandomQuestion = async () => {
    setLoading(true);
    setSelectedOption(null);
    setShowFeedback(false);
    setIsCorrect(null);

    try {
      const response = await questionApi.getRandomQuestion(courseId);
      if (response.data) {
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 100,
          useNativeDriver: true,
        }).start(() => {
          setQuestion(response.data);
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }).start();
        });
      }
    } catch (error) {
      console.error('Error fetching question:', error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Send user's answer to the backend
   */
  const submitAnswer = async (selectedAnswer) => {
    if (!isLoggedIn || !userId || !question) {
      console.warn('Cannot submit answer because data is missing.');
      return;
    }

    const data = {
      question_id: question.id,
      user_id: userId,
      answer: selectedAnswer,
    };

    try {
      const response = await answerApi.userAnswers(data);
      console.log('Answer submitted successfully:', response.data);
    } catch (error) {
      console.error(
        'Error submitting answer:',
        error.response?.data || error.message
      );
    }
  };

  /**
   * When user selects an option
   */
  const handleOptionPress = (opt) => {
    setSelectedOption(opt);
    setShowFeedback(true);

    const correct = opt.toLowerCase() === question.answer.toLowerCase();
    setIsCorrect(correct);

    submitAnswer(opt);

    setTimeout(fetchRandomQuestion, 1500);
  };

  /**
   * Save slider feedback
   */
  const handleSliderComplete = async (value) => {
    if (!isLoggedIn || !userId || !question) {
      console.warn('Cannot submit slider feedback because data is missing.');
      return;
    }

    const data = {
      question_id: question.id,
      user_id: userId,
      feedback: value.toString(),
    };

    try {
      const response = await feedbackApi.addFeedback(data);
      console.log('Feedback submitted successfully:', response.data);
    } catch (error) {
      console.error(
        'Error submitting feedback:',
        error.response?.data || error.message
      );
    }
  };

  /**
   * On mount
   */
  useEffect(() => {
    checkLoginStatus();
    fetchRandomQuestion();
  }, [courseId]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4A90E2" />
      </View>
    );
  }

  if (!question) {
    return (
      <View style={styles.center}>
        <Text>No question available.</Text>
      </View>
    );
  }

  const getButtonStyle = (opt) => {
    if (!showFeedback) return styles.optionButton;

    if (opt.toLowerCase() === question.answer.toLowerCase()) {
      return { ...styles.optionButton, backgroundColor: '#4CAF50', borderColor: '#4CAF50' };
    }

    if (opt === selectedOption && !isCorrect) {
      return { ...styles.optionButton, backgroundColor: '#F44336', borderColor: '#F44336' };
    }

    return styles.optionButton;
  };

  const getTextStyle = (opt) => {
    if (!showFeedback) return styles.optionText;
    return { ...styles.optionText, color: '#fff', fontWeight: 'bold' };
  };

  return (
    <Animated.View style={{ ...styles.container, opacity: fadeAnim }}>
      <Text style={styles.questionText}>{question.text}</Text>

      {options.map((opt) => (
        <TouchableOpacity
          key={opt}
          style={getButtonStyle(opt)}
          disabled={showFeedback}
          onPress={() => handleOptionPress(opt)}
        >
          <Text style={getTextStyle(opt)}>
            {opt.toUpperCase()}. {question[opt]}
          </Text>
        </TouchableOpacity>
      ))}

      {isLoggedIn && (
        <View style={styles.sliderContainer}>
          <Text style={styles.sliderLabel}>How hard was this question?</Text>
          <Slider
            style={{ width: '100%', height: 30 }}
            minimumValue={1}
            maximumValue={3}
            step={1}
            value={sliderValue}
            minimumTrackTintColor={
              sliderValue === 1 ? '#4CAF50' : sliderValue === 2 ? '#FFEB3B' : '#F44336'
            }
            maximumTrackTintColor="#ddd"
            thumbTintColor={
              sliderValue === 1 ? '#4CAF50' : sliderValue === 2 ? '#FFEB3B' : '#F44336'
            }
            onValueChange={(value) => setSliderValue(value)}
            onSlidingComplete={handleSliderComplete}
          />
          <View style={styles.sliderColorHint}>
            <View style={[styles.colorBox, { backgroundColor: '#4CAF50' }]} />
            <View style={[styles.colorBox, { backgroundColor: '#FFEB3B' }]} />
            <View style={[styles.colorBox, { backgroundColor: '#F44336' }]} />
          </View>
          <View style={styles.sliderLabels}>
            <Text style={styles.labelText}>Easy</Text>
            <Text style={styles.labelText}>Medium</Text>
            <Text style={styles.labelText}>Hard</Text>
          </View>
        </View>
      )}

      {/* Add To List Button */}
      <TouchableOpacity style={styles.addButton} onPress={() => console.log("Add To List pressed")}>
        <Text style={styles.addButtonText}>Add To List</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  questionText: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
  },
  optionButton: {
    paddingVertical: 15,
    paddingHorizontal: 10,
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  optionText: { fontSize: 18, color: '#333' },
  sliderContainer: {
    marginTop: 30,
    alignItems: 'stretch',
    paddingHorizontal: 20,
  },
  sliderLabel: {
    textAlign: 'center',
    fontSize: 16,
    marginBottom: 10,
    color: '#333',
    fontWeight: '500',
  },
  sliderColorHint: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 5,
    marginHorizontal: 20,
  },
  colorBox: {
    width: 20,
    height: 5,
    borderRadius: 2,
  },
  sliderLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 5,
    marginHorizontal: 10,
  },
  labelText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  addButton: {
    marginTop: 30,
    backgroundColor: '#4A90E2',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});


----- dop0o ho messo add to list solo per utenti registrati