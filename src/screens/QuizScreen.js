import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Animated,
  Modal,
  FlatList,
} from 'react-native';
import { useRoute } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { jwtDecode } from 'jwt-decode';
import Slider from '@react-native-community/slider';

import questionApi from '../api/questionApi';
import answerApi from '../api/answerApi';
import feedbackApi from '../api/feedbackApi';
import listApi from '../api/listApi';
import listquestionApi from '../api/listquestionApi';

export default function QuizScreen() {
  const route = useRoute();
  const { courseId, filter, listId } = route.params;

  const [question, setQuestion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedOption, setSelectedOption] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userId, setUserId] = useState(null);

  // Slider state - default Medium
  const [sliderValue, setSliderValue] = useState(2);

  // Lists modal state
  const [showListsModal, setShowListsModal] = useState(false);
  const [userLists, setUserLists] = useState([]);
  const [loadingLists, setLoadingLists] = useState(false);
  const [addingToList, setAddingToList] = useState(false);

  // Filter state
  const [filteredQuestions, setFilteredQuestions] = useState([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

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
   * Fetch questions based on filter type
   */
  const fetchFilteredQuestions = async () => {
    if (!isLoggedIn || !userId) {
      console.warn('Cannot fetch filtered questions because user is not logged in.');
      return [];
    }

    try {
      let response;
      
      switch (filter) {
        case 'mistaken':
          // Assuming you have an API endpoint for mistaken questions
          response = await questionApi.getMistakenQuestions(courseId, userId);
          break;
        case 'unseen':
          // Assuming you have an API endpoint for unseen questions
          response = await questionApi.getUnseenQuestions(courseId, userId);
          break;
        case 'list':
          if (listId) {
            // Assuming you have an API endpoint for questions from a specific list
            response = await listquestionApi.getQuestionsByList(listId);
          } else {
            console.warn('List filter specified but no listId provided');
            return [];
          }
          break;
        default:
          // No filter, return empty array to use random question logic
          return [];
      }

      return response?.data || [];
    } catch (error) {
      console.error(`Error fetching ${filter} questions:`, error);
      return [];
    }
  };

  /**
   * Fetch a random question or get next from filtered questions
   */
  const fetchQuestion = async () => {
    setLoading(true);
    setSelectedOption(null);
    setShowFeedback(false);
    setIsCorrect(null);

    try {
      let questionToShow = null;

      if (filter && filteredQuestions.length === 0) {
        // First time loading with a filter - fetch filtered questions
        const questions = await fetchFilteredQuestions();
        setFilteredQuestions(questions);
        
        if (questions.length > 0) {
          questionToShow = questions[0];
          setCurrentQuestionIndex(0);
        }
      } else if (filter && filteredQuestions.length > 0) {
        // We have filtered questions, get the next one
        if (currentQuestionIndex < filteredQuestions.length - 1) {
          const nextIndex = currentQuestionIndex + 1;
          questionToShow = filteredQuestions[nextIndex];
          setCurrentQuestionIndex(nextIndex);
        } else {
          // Reached end of filtered questions, cycle back to beginning
          questionToShow = filteredQuestions[0];
          setCurrentQuestionIndex(0);
        }
      } else {
        // No filter or filter not supported, get random question
        const response = await questionApi.getRandomQuestion(courseId);
        questionToShow = response?.data;
      }

      if (questionToShow) {
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 100,
          useNativeDriver: true,
        }).start(() => {
          setQuestion(questionToShow);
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
    setTimeout(fetchQuestion, 1500);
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
   * Fetch user's lists
   */
  const fetchUserLists = async () => {
    if (!isLoggedIn || !userId) {
      console.warn('Cannot fetch lists because user is not logged in.');
      return;
    }

    setLoadingLists(true);
    try {
      const response = await listApi.getLists(userId);
      setUserLists(response.data || []);
    } catch (error) {
      console.error('Error fetching user lists:', error.response?.data || error.message);
      setUserLists([]);
    } finally {
      setLoadingLists(false);
    }
  };

  /**
   * Handle Add to List button press
   */
  const handleAddToListPress = () => {
    setShowListsModal(true);
    fetchUserLists();
  };

  /**
   * Handle selecting a list
   */
  const handleListSelect = async (list) => {
    if (!question || !question.id || !list || !list.id) {
      console.warn('Cannot add question to list: missing data');
      return;
    }

    setAddingToList(true);
    
    const data = {
      list_id: list.id,
      question_id: question.id
    };

    try {
      const response = await listquestionApi.addQuestionToList(data);
      console.log('Question added to list successfully:', data);
    } catch (error) {
      console.error('Error adding question to list:', error.response?.data || error.message);
    } finally {
      setAddingToList(false);
      setShowListsModal(false);
    }
  };

  /**
   * Get filter display text for header
   */
  const getFilterDisplayText = () => {
    switch (filter) {
      case 'mistaken':
        return 'Mistaken Questions';
      case 'unseen':
        return 'Unseen Questions';
      case 'list':
        return 'List Questions';
      default:
        return 'Random Questions';
    }
  };

  /**
   * On mount
   */
  useEffect(() => {
    checkLoginStatus();
  }, []);

  // Fetch question when login status changes or filter params change
  useEffect(() => {
    if (isLoggedIn !== null) { // Wait for login check to complete
      fetchQuestion();
    }
  }, [courseId, filter, listId, isLoggedIn]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4A90E2" />
      </View>
    );
  }

  if (!question) {
    const noQuestionsMessage = filter 
      ? `No ${filter} questions available for this course.`
      : 'No question available.';
    
    return (
      <View style={styles.center}>
        <Text style={styles.noQuestionText}>{noQuestionsMessage}</Text>
        {filter && (
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backButtonText}>Go Back</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  const getButtonStyle = (opt) => {
    if (!showFeedback) return styles.optionButton;

    if (opt.toLowerCase() === question.answer.toLowerCase()) {
      return {
        ...styles.optionButton,
        backgroundColor: '#4CAF50',
        borderColor: '#4CAF50'
      };
    }

    if (opt === selectedOption && !isCorrect) {
      return {
        ...styles.optionButton,
        backgroundColor: '#F44336',
        borderColor: '#F44336'
      };
    }

    return styles.optionButton;
  };

  const getTextStyle = (opt) => {
    if (!showFeedback) return styles.optionText;
    return { ...styles.optionText, color: '#fff', fontWeight: 'bold' };
  };

  return (
    <Animated.View style={{ ...styles.container, opacity: fadeAnim }}>
      {/* Filter Header */}
      {filter && (
        <View style={styles.filterHeader}>
          <Text style={styles.filterText}>{getFilterDisplayText()}</Text>
          {filteredQuestions.length > 0 && (
            <Text style={styles.progressText}>
              {currentQuestionIndex + 1} / {filteredQuestions.length}
            </Text>
          )}
        </View>
      )}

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
              sliderValue === 1
                ? '#4CAF50'
                : sliderValue === 2
                ? '#FFEB3B'
                : '#F44336'
            }
            maximumTrackTintColor="#ddd"
            thumbTintColor={
              sliderValue === 1
                ? '#4CAF50'
                : sliderValue === 2
                ? '#FFEB3B'
                : '#F44336'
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

      {/* Add To List Button - Only visible when logged in and not in list mode */}
      {isLoggedIn && filter !== 'list' && (
        <TouchableOpacity
          style={styles.addButton}
          onPress={handleAddToListPress}
        >
          <Text style={styles.addButtonText}>Add To List</Text>
        </TouchableOpacity>
      )}

      {/* Lists Modal */}
      <Modal
        visible={showListsModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowListsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select a List</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowListsModal(false)}
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>

            {loadingLists ? (
              <View style={styles.modalLoading}>
                <ActivityIndicator size="large" color="#4A90E2" />
                <Text style={styles.loadingText}>Loading your lists...</Text>
              </View>
            ) : userLists.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>No lists found</Text>
                <Text style={styles.emptyStateSubtext}>Create a list first to add questions to it</Text>
              </View>
            ) : (
              <FlatList
                data={userLists}
                keyExtractor={(item) => item.id?.toString() || item.name}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.listItem,
                      addingToList && styles.listItemDisabled
                    ]}
                    onPress={() => handleListSelect(item)}
                    disabled={addingToList}
                  >
                    <Text style={styles.listItemText}>{item.name || item.title}</Text>
                    <Text style={styles.listItemSubtext}>
                      {item.description || 'No description'}
                    </Text>
                  </TouchableOpacity>
                )}
                style={styles.listContainer}
              />
            )}

            {addingToList && (
              <View style={styles.addingOverlay}>
                <ActivityIndicator size="large" color="#4A90E2" />
                <Text style={styles.addingText}>Adding question to list...</Text>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff'
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  filterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  filterText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4A90E2',
  },
  progressText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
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
  optionText: {
    fontSize: 18,
    color: '#333'
  },
  noQuestionText: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  backButton: {
    backgroundColor: '#4A90E2',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    width: '90%',
    maxHeight: '70%',
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    padding: 5,
  },
  closeButtonText: {
    fontSize: 18,
    color: '#666',
  },
  modalLoading: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  listContainer: {
    maxHeight: 400,
  },
  listItem: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  listItemText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  listItemSubtext: {
    fontSize: 14,
    color: '#666',
  },
  listItemDisabled: {
    opacity: 0.5,
  },
  addingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
});